import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { adminClient, json, processQueue } from "../_shared/email/queue.ts";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Called by the database's scheduled job. Only a caller holding the worker token may run it.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, corsHeaders);

  try {
    const admin = adminClient();
    const provided = req.headers.get("x-email-worker-token") ?? "";
    const { data: settings, error } = await admin.from("email_settings").select("worker_token").single();
    if (error || !settings?.worker_token) throw new Error("Worker settings unavailable");
    if (!provided || !safeEqual(provided, settings.worker_token)) {
      return json({ error: "Unauthorized" }, 401, corsHeaders);
    }

    const work = processQueue(admin).then(
      (stats) => console.log("email queue run:", JSON.stringify(stats)),
      (error) => console.error("Email worker failed:", error),
    );
    // Acknowledge the scheduled HTTP request promptly; processing has its own bounded background lifetime.
    // deno-lint-ignore no-explicit-any
    const runtime = (globalThis as any).EdgeRuntime;
    if (runtime?.waitUntil) runtime.waitUntil(work); else await work;
    return json({ accepted: true }, 202, corsHeaders);
  } catch (error) {
    console.error("Error in email-worker:", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 500, corsHeaders);
  }
});
