import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { adminClient, enqueueEmail, json, kickWorker, SITE_URL } from "../_shared/email/queue.ts";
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
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    const { error: insertError } = await admin
      .from("password_reset_tokens")
      .insert({ user_id: user.id, token, expires_at: expiresAt.toISOString() });
    if (insertError) {
      console.error("Error storing token:", insertError);
      throw new Error("Failed to create reset token");
    }

    const result = await enqueueEmail(admin, {
      idempotencyKey: resetIdempotencyKey(user.id),
      template: "password-reset",
      props: { resetLink: `${SITE_URL}/reset-password?token=${token}` },
      to: user.email,
      userId: user.id,
    });

    if (!result.queued) {
      // A reset email for this account was queued moments ago; keep that link valid and drop this one.
      await admin.from("password_reset_tokens").delete().eq("token", token);
      return ok();
    }

    // Invalidate older links for this account.
    await admin.from("password_reset_tokens").delete().eq("user_id", user.id).neq("token", token);
    kickWorker(admin);
    return ok();
  } catch (error) {
    console.error("Error in request-password-reset:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
