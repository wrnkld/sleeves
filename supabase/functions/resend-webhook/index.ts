import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { adminClient, json } from "../_shared/email/queue.ts";
import { suppressionForEvent } from "../_shared/email/policy.ts";

import { verifySignature } from "../_shared/email/signature.ts";
import { z } from "npm:zod@3.23.8";

// Delivery tracking: Resend calls this when an email is delivered, bounces, is marked as spam, etc.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, corsHeaders);

  try {
    const secret = Deno.env.get("RESEND_WEBHOOK_SECRET");
    if (!secret) return json({ error: "Webhook secret is not configured" }, 503, corsHeaders);

    const id = req.headers.get("svix-id") ?? "";
    const timestamp = req.headers.get("svix-timestamp") ?? "";
    const signature = req.headers.get("svix-signature") ?? "";
    const raw = await req.text();

    let valid = false;
    try {
      valid = !!id && !!timestamp && !!signature && (await verifySignature(secret, id, timestamp, signature, raw));
    } catch {
      valid = false;
    }
    if (!valid) return json({ error: "Invalid signature" }, 401, corsHeaders);

    const schema = z.object({
      type: z.string().min(1).max(80), created_at: z.string().optional(),
      data: z.object({
        email_id: z.string().min(1).max(100),
        to: z.array(z.string().email().max(320)).max(100),
        bounce: z.object({ type: z.string().optional(), subType: z.string().optional(), message: z.string().optional() }).passthrough().optional(),
      }).passthrough(),
    });
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return json({ error: "Invalid webhook payload" }, 400, corsHeaders);
    const { type, data, created_at } = parsed.data;
    if (!type.startsWith("email.")) return json({ ignored: true }, 200, corsHeaders);

    const admin = adminClient();
    const status = type.replace(/^email\./, "");
    const { data: applied, error } = await admin.rpc("apply_email_webhook", {
      p_event_id: id, p_resend_id: data.email_id, p_event: status,
      p_detail: { resendId: data.email_id, to: data.to, bounce: data.bounce ?? null, at: created_at ?? null },
      p_recipients: data.to.map((email) => email.trim().toLowerCase()),
      p_suppression: suppressionForEvent(type, data.bounce?.type),
    });
    if (error) throw new Error(`Failed to apply webhook: ${error.message}`);
    if (!applied) return json({ duplicate: true }, 200, corsHeaders);

    return json({ received: true }, 200, corsHeaders);
  } catch (error) {
    console.error("Error in resend-webhook:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
