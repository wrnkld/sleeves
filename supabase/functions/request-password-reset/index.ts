import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { adminClient, json, kickWorker, SITE_URL } from "../_shared/email/queue.ts";
import { resetIdempotencyKey } from "../_shared/email/policy.ts";

const BodySchema = z.object({ email: z.string().trim().email().max(320) });

function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Email is required" }, 400, corsHeaders);
    const { email } = parsed.data;

    const admin = adminClient();
    // Never reveal whether an account exists: every path below answers success.
    const ok = () => json({ success: true }, 200, corsHeaders);

    const { data: rows, error: lookupError } = await admin.rpc("get_auth_user_by_email", { p_email: email });
    if (lookupError) {
      console.error("Account lookup failed:", lookupError.message);
      return ok();
    }
    const user = rows?.[0] as { id: string; email: string } | undefined;
    if (!user) return ok();

    const token = generateToken();
    const { data: queued, error: queueError } = await admin.rpc("enqueue_password_reset", {
      p_user_id: user.id, p_email: user.email, p_key: resetIdempotencyKey(user.id),
      p_token: token, p_reset_link: `${SITE_URL}/reset-password?token=${token}`,
    });
    if (queueError) throw new Error(`Could not queue reset: ${queueError.message}`);
    if (!queued) return ok();

    kickWorker(admin);
    return ok();
  } catch (error) {
    console.error("Error in request-password-reset:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
