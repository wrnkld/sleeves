import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { adminClient, json, logEvent } from "../_shared/email/queue.ts";

const TokenSchema = z.string().regex(/^[a-f0-9]{32,128}$/);
const ActionSchema = z.enum(["lookup", "unsubscribe"]);

function mask(email: string): string {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}${"•".repeat(Math.max(name.length - 1, 2))}@${domain}`;
}

// Public: the unsubscribe page and mail apps' one-click unsubscribe both land here.
// The private token in the link is what proves the request is for that address.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405, corsHeaders);

  try {
    const url = new URL(req.url);
    let token: unknown = url.searchParams.get("token");
    // A plain GET only looks up; a mail app's one-click POST unsubscribes.
    let action: unknown = req.method === "GET" ? "lookup" : "unsubscribe";

    if (req.method === "POST" && (req.headers.get("content-type") ?? "").includes("application/json")) {
      const body = await req.json().catch(() => ({}));
      token = body?.token ?? token;
      action = body?.action ?? action;
    }

    const parsedToken = TokenSchema.safeParse(token);
    const parsedAction = ActionSchema.safeParse(action);
    if (!parsedToken.success || !parsedAction.success) return json({ error: "Invalid unsubscribe link" }, 400, corsHeaders);

    const admin = adminClient();
    const { data: link } = await admin
      .from("email_unsubscribe_links")
      .select("email")
      .eq("token", parsedToken.data)
      .maybeSingle();
    if (!link) return json({ error: "Invalid unsubscribe link" }, 404, corsHeaders);

    const { data: existing } = await admin.from("email_suppressions").select("reason").eq("email", link.email).maybeSingle();

    if (parsedAction.data === "lookup") {
      return json({ email: mask(link.email), unsubscribed: !!existing }, 200, corsHeaders);
    }

    if (!existing) {
      const { error } = await admin
        .from("email_suppressions")
        .upsert({ email: link.email, reason: "unsubscribe", source: "link" }, { onConflict: "email", ignoreDuplicates: true });
      if (error) throw new Error(`Failed to unsubscribe: ${error.message}`);
      await logEvent(admin, null, "unsubscribed", { email: link.email });
    }
    return json({ success: true, email: mask(link.email), unsubscribed: true }, 200, corsHeaders);
  } catch (error) {
    console.error("Error in email-unsubscribe:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
