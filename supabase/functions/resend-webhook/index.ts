import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { adminClient, json } from "../_shared/email/queue.ts";
import { shouldAdvanceDelivery, suppressionForEvent } from "../_shared/email/policy.ts";

const TOLERANCE_SECONDS = 5 * 60;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Resend signs webhooks with Svix: HMAC-SHA256 over "id.timestamp.body". */
async function verifySignature(secret: string, id: string, timestamp: string, signatureHeader: string, body: string): Promise<boolean> {
  const ts = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > TOLERANCE_SECONDS) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    b64ToBytes(secret.replace(/^whsec_/, "")),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${body}`));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));

  return signatureHeader
    .split(" ")
    .map((part) => part.split(","))
    .some(([version, sig]) => version === "v1" && !!sig && safeEqual(sig, expected));
}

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

    let payload: { type?: string; created_at?: string; data?: Record<string, unknown> };
    try {
      payload = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid JSON" }, 400, corsHeaders);
    }
    const type = String(payload.type ?? "");
    const data = payload.data ?? {};
    if (!type.startsWith("email.")) return json({ ignored: true }, 200, corsHeaders);

    const admin = adminClient();
    const resendId = typeof data.email_id === "string" ? data.email_id : null;
    const bounce = (data.bounce ?? {}) as { type?: string; subType?: string; message?: string };

    const { data: job } = resendId
      ? await admin.from("email_queue").select("id, delivery_status").eq("resend_id", resendId).maybeSingle()
      : { data: null };

    // The same webhook can be delivered more than once; the unique event id makes repeats a no-op.
    const { data: inserted, error: eventError } = await admin
      .from("email_events")
      .upsert(
        {
          queue_id: job?.id ?? null,
          event: type.replace(/^email\./, ""),
          provider_event_id: id,
          detail: { resendId, to: data.to ?? null, bounce: data.bounce ?? null, at: payload.created_at ?? null },
        },
        { onConflict: "provider_event_id", ignoreDuplicates: true },
      )
      .select("id");
    if (eventError) throw new Error(`Failed to log event: ${eventError.message}`);
    if (!inserted?.length) return json({ duplicate: true }, 200, corsHeaders);

    const status = type.replace(/^email\./, "");
    if (job && shouldAdvanceDelivery(job.delivery_status, status)) {
      await admin
        .from("email_queue")
        .update({ delivery_status: status, delivery_updated_at: new Date().toISOString() })
        .eq("id", job.id);
    }

    const reason = suppressionForEvent(type, bounce.type);
    if (reason) {
      const recipients = (Array.isArray(data.to) ? data.to : [data.to])
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().toLowerCase());
      for (const email of recipients) {
        // A bounce or complaint outranks an earlier unsubscribe.
        await admin.from("email_suppressions").upsert({ email, reason, source: `resend:${type}` }, { onConflict: "email" });
      }
    }

    return json({ received: true }, 200, corsHeaders);
  } catch (error) {
    console.error("Error in resend-webhook:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
