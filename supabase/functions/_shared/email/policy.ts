// Pure rules for the email queue. No I/O here so they can be unit tested.

export type EmailCategory = "transactional" | "broadcast";
export type SuppressionReason = "bounce" | "complaint" | "unsubscribe";

/** Wait before retry N (after the Nth failed attempt). 5 attempts span ~43 minutes. */
export const BACKOFF_SECONDS = [30, 120, 600, 1800];
export const DEFAULT_MAX_ATTEMPTS = 5;

export function backoffSeconds(attempts: number): number {
  const i = Math.min(Math.max(attempts, 1), BACKOFF_SECONDS.length) - 1;
  return BACKOFF_SECONDS[i];
}

export type SendOutcome =
  | { kind: "sent" }
  | { kind: "rate_limited"; pauseSeconds: number }
  | { kind: "retry"; delaySeconds: number }
  | { kind: "dead"; reason: string };

/**
 * Decide what to do with a Resend response.
 * status 0 means the request never completed (network error or timeout).
 */
export function classifySendResult(input: {
  status: number;
  retryAfter?: string | null;
  errorName?: string | null;
  attempts: number;
  maxAttempts?: number;
}): SendOutcome {
  const { status, retryAfter, errorName, attempts } = input;
  const maxAttempts = input.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;

  if (status >= 200 && status < 300) return { kind: "sent" };

  if (status === 429) {
    // Quota exhaustion will not clear in seconds: back off for an hour.
    if (errorName && errorName.includes("quota")) {
      return { kind: "rate_limited", pauseSeconds: 3600 };
    }
    const parsed = Number.parseInt(retryAfter ?? "", 10);
    const pauseSeconds = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 3600) : 5;
    return { kind: "rate_limited", pauseSeconds };
  }

  if (status === 409 && errorName === "invalid_idempotent_request") {
    return { kind: "dead", reason: "idempotency_conflict" };
  }

  const transient = status === 0 || status === 408 || status === 409 || status >= 500;
  if (transient) {
    if (attempts >= maxAttempts) return { kind: "dead", reason: "max_attempts" };
    return { kind: "retry", delaySeconds: backoffSeconds(attempts) };
  }

  // Any other 4xx: Resend rejected the request and retrying will not help.
  return { kind: "dead", reason: "rejected" };
}

export function isExpired(createdAt: string | Date, ttlMinutes: number, now: Date = new Date()): boolean {
  return now.getTime() - new Date(createdAt).getTime() > ttlMinutes * 60_000;
}

/** Bounces and complaints block everything; an unsubscribe only blocks announcements. */
export function suppressionBlocks(reason: SuppressionReason | null | undefined, category: EmailCategory): boolean {
  if (!reason) return false;
  if (reason === "unsubscribe") return category === "broadcast";
  return true;
}

/** Which Resend webhook events put an address on the suppression list. */
export function suppressionForEvent(type: string, bounceType?: string | null): SuppressionReason | null {
  if (type === "email.complained") return "complaint";
  if (type === "email.bounced") {
    const t = (bounceType ?? "").toLowerCase();
    if (t === "transient" || t === "temporary" || t === "undetermined") return null;
    return "bounce";
  }
  return null;
}

const DELIVERY_RANK: Record<string, number> = {
  sent: 1,
  delivery_delayed: 2,
  delivered: 3,
  opened: 4,
  clicked: 5,
  failed: 6,
  suppressed: 6,
  bounced: 6,
  complained: 7,
};

/** Webhooks can arrive out of order; never move a delivery status backwards. */
export function shouldAdvanceDelivery(current: string | null | undefined, next: string): boolean {
  const n = DELIVERY_RANK[next];
  if (!n) return false;
  return n >= (DELIVERY_RANK[current ?? ""] ?? 0);
}

/** One reset email per account per minute. */
export function resetIdempotencyKey(userId: string, nowMs: number = Date.now()): string {
  return `reset:${userId}:${Math.floor(nowMs / 60_000)}`;
}

export function welcomeIdempotencyKey(userId: string): string {
  return `welcome:${userId}`;
}
