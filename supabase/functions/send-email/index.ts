import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { adminClient, enqueueEmail, json, kickWorker, sha256Hex } from "../_shared/email/queue.ts";
import { getCaller } from "../_shared/email/auth.ts";
import { welcomeIdempotencyKey } from "../_shared/email/policy.ts";

const BodySchema = z.object({
  to: z.string().trim().email().max(320),
  type: z.enum(["welcome", "onboarding", "custom"]),
  data: z
    .object({
      username: z.string().max(60).optional(),
      subject: z.string().min(1).max(200).optional(),
      html: z.string().min(1).max(200_000).optional(),
    })
    .optional(),
});

/** A welcome email can only be requested for an account created in the last 15 minutes. */
const WELCOME_WINDOW_MS = 15 * 60_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400, corsHeaders);
    const { to, type, data } = parsed.data;

    const admin = adminClient();
    const caller = await getCaller(req, admin);

    if (type === "custom") {
      if (!caller?.isAdmin) return json({ error: "Forbidden: Admin access required" }, 403, corsHeaders);
      if (!data?.subject || !data?.html) return json({ error: "Subject and html are required" }, 400, corsHeaders);
      // Same content to the same address is only accepted once per 10 minutes.
      const bucket = Math.floor(Date.now() / 600_000);
      const hash = (await sha256Hex(`${to}\n${data.subject}\n${data.html}`)).slice(0, 32);
      const result = await enqueueEmail(admin, {
        idempotencyKey: `custom:${hash}:${bucket}`,
        template: "custom",
        props: { subject: data.subject, html: data.html },
        to,
      });
      if (result.queued) kickWorker(admin);
      return json({ queued: result.queued, id: result.id ?? null }, 200, corsHeaders);
    }

    if (type === "onboarding" && !caller) return json({ error: "Unauthorized" }, 401, corsHeaders);

    // welcome / onboarding only ever go to a real account's own address.
    const { data: rows, error: lookupError } = await admin.rpc("get_auth_user_by_email", { p_email: to });
    if (lookupError) throw new Error(`Account lookup failed: ${lookupError.message}`);
    const account = rows?.[0] as { id: string; email: string; created_at: string } | undefined;
    if (!account) return json(caller ? { queued: false } : { success: true }, 200, corsHeaders);

    const isSelf = caller?.id === account.id;
    if (type === "welcome") {
      const isNew = Date.now() - new Date(account.created_at).getTime() < WELCOME_WINDOW_MS;
      if (!isNew && !caller?.isAdmin) return json(caller ? { queued: false } : { success: true }, 200, corsHeaders);
    } else if (!isSelf && !caller?.isAdmin) {
      return json({ error: "Forbidden" }, 403, corsHeaders);
    }

    const { data: profile } = await admin.from("profiles").select("username").eq("id", account.id).maybeSingle();
    const username = profile?.username ?? data?.username ?? "";

    const result = await enqueueEmail(admin, {
      idempotencyKey: type === "welcome" ? welcomeIdempotencyKey(account.id) : `onboarding:${account.id}`,
      template: type,
      props: { username },
      to: account.email,
      userId: account.id,
    });
    if (result.queued) kickWorker(admin);
    return json(caller ? { queued: result.queued, id: result.id ?? null } : { success: true }, 200, corsHeaders);
  } catch (error) {
    console.error("Error in send-email function:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
