import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  classifySendResult,
  type EmailCategory,
  isExpired,
  suppressionBlocks,
  type SuppressionReason,
} from "./policy.ts";
import { renderTemplate, TEMPLATES } from "./templates/registry.ts";

export const FROM_ADDRESS = "Sleeves <noreply@sleeves.app>";
export const SITE_URL = "https://sleeves.app";
const RESEND_URL = "https://api.resend.com/emails";
/** Project rule: external API requests time out after 9 seconds. */
const RESEND_TIMEOUT_MS = 9_000;

export function adminClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

export function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function logEvent(
  admin: SupabaseClient,
  queueId: string | null,
  event: string,
  detail: Record<string, unknown> = {},
): Promise<void> {
  const { error } = await admin.from("email_events").insert({ queue_id: queueId, event, detail });
  if (error) console.error("email_events insert failed:", error.message);
}

/** Add one email to the queue. Returns queued=false when the same email was already queued. */
export async function enqueueEmail(
  admin: SupabaseClient,
  input: { idempotencyKey: string; template: string; props?: Record<string, unknown>; to: string; userId?: string | null },
): Promise<{ queued: boolean; id?: string }> {
  const def = TEMPLATES[input.template];
  if (!def) throw new Error(`Unknown email template: ${input.template}`);

  const { data: id, error } = await admin.rpc("enqueue_email_job", {
    p_key: input.idempotencyKey, p_template: input.template, p_category: def.category,
    p_props: input.props ?? {}, p_email: input.to.trim().toLowerCase(), p_user_id: input.userId ?? null,
  });
  if (error) throw new Error(`Failed to queue email: ${error.message}`);
  if (!id) return { queued: false };
  return { queued: true, id };
}

/** Send what is waiting right away, without holding up the response to the caller. */
export function kickWorker(admin: SupabaseClient): void {
  const run = processQueue(admin).then(
    (stats) => console.log("email queue run:", JSON.stringify(stats)),
    (err) => console.error("email queue run failed:", err),
  );
  // deno-lint-ignore no-explicit-any
  const runtime = (globalThis as any).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(run);
}

interface Settings {
  paused_until: string | null;
  send_delay_ms: number;
  max_attempts: number;
  transactional_ttl_minutes: number;
  broadcast_ttl_minutes: number;
}

interface Job {
  id: string;
  category: EmailCategory;
  template: string;
  props: Record<string, unknown>;
  to_email: string;
  attempts: number;
  created_at: string;
  rendered_payload?: Record<string, unknown> | null;
}

type JobResult = "sent" | "retry" | "dead" | "suppressed" | "rate_limited";

export interface QueueStats {
  sent: number;
  retry: number;
  dead: number;
  suppressed: number;
  rate_limited: number;
  paused: boolean;
  drained: boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function processQueue(admin: SupabaseClient, budgetMs = 45_000): Promise<QueueStats> {
  const started = Date.now();
  const stats: QueueStats = { sent: 0, retry: 0, dead: 0, suppressed: 0, rate_limited: 0, paused: false, drained: false };

  const leaseId = crypto.randomUUID();
  const { data: acquired, error: leaseError } = await admin.rpc("email_acquire_lease", { p_lease_id: leaseId });
  if (leaseError) throw new Error(leaseError.message);
  if (!acquired) return stats;
  try {
    const { data: settings, error: settingsError } = await admin.from("email_settings").select("*").single();
    if (settingsError || !settings) throw new Error(`email_settings unavailable: ${settingsError?.message}`);

    if (settings.paused_until && new Date(settings.paused_until).getTime() > Date.now()) {
      stats.paused = true;
      return stats;
    }

    while (Date.now() - started < budgetMs) {
      const { data: jobs, error } = await admin.rpc("claim_email_jobs", { p_limit: 1 });
      if (error) throw new Error(`claim_email_jobs failed: ${error.message}`);
      const job = jobs?.[0] as Job | undefined;
      if (!job) break;

      let result: JobResult;
      try {
        result = await processJob(admin, settings as Settings, job);
      } catch (err) {
        // Unexpected failure: leave it for the next run rather than losing it.
        console.error(`email ${job.id} crashed:`, err);
        result = await applyOutcome(admin, settings as Settings, job, { status: 0, errorName: "worker_error", message: String(err) });
      }
      stats[result]++;

      if (result === "rate_limited") {
        stats.paused = true;
        break;
      }
      if (result === "sent") await sleep((settings as Settings).send_delay_ms);
    }

    const { data: drained } = await admin.rpc("email_queue_sleep");
    stats.drained = drained === true;
    return stats;
  } finally {
    await admin.rpc("email_release_lease", { p_lease_id: leaseId });
  }
}

async function transition(admin: SupabaseClient, job: Job, patch: Record<string, unknown>, event: string, detail: Record<string, unknown>): Promise<void> {
  const { error } = await admin.rpc("email_transition", { p_id: job.id, p_patch: patch, p_event: event, p_detail: detail });
  if (error) throw new Error(`Failed to persist email outcome: ${error.message}`);
}

async function finish(
  admin: SupabaseClient,
  job: Job,
  status: "sent" | "dead" | "suppressed",
  patch: Record<string, unknown>,
  event: string,
  detail: Record<string, unknown>,
): Promise<void> {
  await transition(admin, job, { status, locked_until: null, ...patch }, event, detail);
}

async function applyOutcome(
  admin: SupabaseClient,
  settings: Settings,
  job: Job,
  res: { status: number; retryAfter?: string | null; errorName?: string | null; message?: string | null; resendId?: string | null },
): Promise<JobResult> {
  const outcome = classifySendResult({
    status: res.status,
    retryAfter: res.retryAfter,
    errorName: res.errorName,
    attempts: job.attempts,
    maxAttempts: settings.max_attempts,
  });
  const errorText = `${res.status} ${res.errorName ?? ""} ${res.message ?? ""}`.trim().slice(0, 500);

  switch (outcome.kind) {
    case "sent":
      await finish(admin, job, "sent", {
        resend_id: res.resendId ?? null,
        sent_at: new Date().toISOString(),
        delivery_status: "sent",
        delivery_updated_at: new Date().toISOString(),
        last_error: null,
      }, "sent", { resendId: res.resendId, attempt: job.attempts });
      return "sent";

    case "rate_limited": {
      const until = new Date(Date.now() + outcome.pauseSeconds * 1000).toISOString();
      const { error: pauseError } = await admin.from("email_settings").update({ paused_until: until, updated_at: new Date().toISOString() }).eq("id", true);
      if (pauseError) throw new Error(`Could not persist rate-limit pause: ${pauseError.message}`);
      // A rate limit is not the email's fault: hand the attempt back.
      await transition(admin, job, {
        status: "pending", attempts: Math.max(job.attempts - 1, 0), next_attempt_at: until,
        locked_until: null, last_error: errorText,
      }, "rate_limited", { pausedUntil: until, error: errorText });
      return "rate_limited";
    }

    case "retry": {
      const next = new Date(Date.now() + outcome.delaySeconds * 1000).toISOString();
      await transition(admin, job, {
        status: "pending", next_attempt_at: next, locked_until: null, last_error: errorText,
      }, "retry", { attempt: job.attempts, nextAttemptAt: next, error: errorText });
      return "retry";
    }

    case "dead":
      await finish(admin, job, "dead", { last_error: errorText }, "dead", {
        reason: outcome.reason,
        attempt: job.attempts,
        error: errorText,
      });
      return "dead";
  }
}

async function processJob(admin: SupabaseClient, settings: Settings, job: Job): Promise<JobResult> {
  const def = TEMPLATES[job.template];
  if (!def) {
    await finish(admin, job, "dead", { last_error: "unknown_template" }, "dead", { reason: "unknown_template" });
    return "dead";
  }

  const ttl = job.category === "broadcast" ? settings.broadcast_ttl_minutes : settings.transactional_ttl_minutes;
  if (isExpired(job.created_at, ttl)) {
    await finish(admin, job, "dead", { last_error: "expired" }, "dead", { reason: "expired", ttlMinutes: ttl });
    return "dead";
  }

  const { data: suppression, error: suppressionError } = await admin
    .from("email_suppressions")
    .select("reason")
    .eq("email", job.to_email)
    .maybeSingle();
  if (suppressionError) throw new Error(`Suppression lookup failed: ${suppressionError.message}`);
  if (suppressionBlocks(suppression?.reason as SuppressionReason | undefined, job.category)) {
    await finish(admin, job, "suppressed", {}, "suppressed", { reason: suppression?.reason });
    return "suppressed";
  }

  const props: Record<string, unknown> = { ...job.props };
  const headers: Record<string, string> = {};

  if (job.template === "broadcast") {
    const { data: broadcast } = await admin
      .from("email_broadcasts")
      .select("subject, html")
      .eq("id", String(props.broadcastId ?? ""))
      .maybeSingle();
    if (!broadcast) {
      await finish(admin, job, "dead", { last_error: "broadcast_missing" }, "dead", { reason: "broadcast_missing" });
      return "dead";
    }
    props.subject = broadcast.subject;
    props.html = broadcast.html;
  }

  if (job.category === "broadcast") {
    await admin.from("email_unsubscribe_links").upsert({ email: job.to_email }, { onConflict: "email", ignoreDuplicates: true });
    const { data: link } = await admin.from("email_unsubscribe_links").select("token").eq("email", job.to_email).single();
    if (!link?.token) throw new Error("could not create unsubscribe link");
    props.unsubscribeUrl = `${SITE_URL}/unsubscribe?token=${link.token}`;
    headers["List-Unsubscribe"] = `<${SITE_URL}/api/email-unsubscribe?token=${link.token}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  let rendered: { subject: string; html: string; text: string };
  try {
    rendered = await renderTemplate(job.template, props);
  } catch (err) {
    await finish(admin, job, "dead", { last_error: `render_error: ${String(err)}`.slice(0, 500) }, "dead", { reason: "render_error" });
    return "dead";
  }
  await admin.from("email_queue").update({ subject: rendered.subject }).eq("id", job.id);

  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");

  const payload = job.rendered_payload ?? {
    from: FROM_ADDRESS, to: [job.to_email], ...rendered,
    ...(Object.keys(headers).length ? { headers } : {}),
    tags: [
      { name: "category", value: job.category },
      { name: "template", value: job.template.replace(/[^a-zA-Z0-9_-]/g, "_") },
    ],
  };
  if (!job.rendered_payload) {
    const { error } = await admin.from("email_queue").update({ rendered_payload: payload }).eq("id", job.id);
    if (error) throw new Error(`Cannot freeze email payload: ${error.message}`);
  }

  let status = 0;
  let retryAfter: string | null = null;
  let errorName: string | null = null;
  let message: string | null = null;
  let resendId: string | null = null;
  try {
    const response = await fetch(RESEND_URL, {
      method: "POST",
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        // Resend drops a repeat of the same key, so a retry after a lost response cannot double-send.
        "Idempotency-Key": `sleeves-${job.id}`,
      },
      body: JSON.stringify(payload),
    });
    status = response.status;
    retryAfter = response.headers.get("retry-after");
    const raw = await response.text();
    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(raw);
    } catch {
      message = raw.slice(0, 300);
    }
    if (response.ok) {
      resendId = typeof body.id === "string" ? body.id : null;
      if (!resendId) { status = 0; errorName = "invalid_provider_response"; }
    } else {
      errorName = (body.name as string) ?? null;
      message = (body.message as string) ?? message;
      console.error(`Resend request failed [${status}]: ${raw.slice(0, 500)}`);
    }
  } catch (err) {
    status = 0;
    errorName = err instanceof Error ? err.name : "network_error";
    message = String(err);
  }

  return await applyOutcome(admin, settings, job, { status, retryAfter, errorName, message, resendId });
}
