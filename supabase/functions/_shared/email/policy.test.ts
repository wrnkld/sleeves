import { assertEquals } from "jsr:@std/assert@1";
import {
  backoffSeconds,
  classifySendResult,
  isExpired,
  resetIdempotencyKey,
  shouldAdvanceDelivery,
  suppressionBlocks,
  suppressionForEvent,
  welcomeIdempotencyKey,
} from "./policy.ts";

Deno.test("a successful send is final", () => {
  assertEquals(classifySendResult({ status: 200, attempts: 1 }), { kind: "sent" });
});

Deno.test("server errors and timeouts retry with growing delays", () => {
  assertEquals(classifySendResult({ status: 500, attempts: 1 }), { kind: "retry", delaySeconds: 30 });
  assertEquals(classifySendResult({ status: 0, attempts: 2 }), { kind: "retry", delaySeconds: 120 });
  assertEquals(classifySendResult({ status: 503, attempts: 4 }), { kind: "retry", delaySeconds: 1800 });
  assertEquals(backoffSeconds(3), 600);
});

Deno.test("the fifth failed attempt goes to the dead letter state", () => {
  assertEquals(classifySendResult({ status: 500, attempts: 5 }), { kind: "dead", reason: "max_attempts" });
});

Deno.test("a rejected request is dead immediately, without retries", () => {
  assertEquals(classifySendResult({ status: 422, attempts: 1 }), { kind: "dead", reason: "rejected" });
  assertEquals(classifySendResult({ status: 403, attempts: 1 }), { kind: "dead", reason: "rejected" });
});

Deno.test("rate limits pause the queue for Retry-After and do not count as failures", () => {
  assertEquals(classifySendResult({ status: 429, retryAfter: "7", attempts: 5 }), { kind: "rate_limited", pauseSeconds: 7 });
  assertEquals(classifySendResult({ status: 429, attempts: 1 }), { kind: "rate_limited", pauseSeconds: 5 });
  assertEquals(
    classifySendResult({ status: 429, errorName: "daily_quota_exceeded", attempts: 1 }),
    { kind: "rate_limited", pauseSeconds: 3600 },
  );
});

Deno.test("emails expire after their time limit", () => {
  const now = new Date("2026-01-01T02:00:00Z");
  assertEquals(isExpired("2026-01-01T00:59:00Z", 60, now), true);
  assertEquals(isExpired("2026-01-01T01:01:00Z", 60, now), false);
});

Deno.test("unsubscribing blocks announcements but not password resets", () => {
  assertEquals(suppressionBlocks("unsubscribe", "broadcast"), true);
  assertEquals(suppressionBlocks("unsubscribe", "transactional"), false);
  assertEquals(suppressionBlocks("bounce", "transactional"), true);
  assertEquals(suppressionBlocks("complaint", "broadcast"), true);
  assertEquals(suppressionBlocks(null, "broadcast"), false);
});

Deno.test("hard bounces and complaints suppress the address, soft bounces do not", () => {
  assertEquals(suppressionForEvent("email.bounced", "Permanent"), "bounce");
  assertEquals(suppressionForEvent("email.bounced", "Transient"), null);
  assertEquals(suppressionForEvent("email.complained"), "complaint");
  assertEquals(suppressionForEvent("email.delivered"), null);
});

Deno.test("delivery status never moves backwards", () => {
  assertEquals(shouldAdvanceDelivery("delivered", "sent"), false);
  assertEquals(shouldAdvanceDelivery("sent", "delivered"), true);
  assertEquals(shouldAdvanceDelivery(null, "bounced"), true);
  assertEquals(shouldAdvanceDelivery("delivered", "nonsense"), false);
});

Deno.test("duplicate keys: one welcome per account, one reset per account per minute", () => {
  assertEquals(welcomeIdempotencyKey("u1"), welcomeIdempotencyKey("u1"));
  const t = 1_800_000_000_000;
  assertEquals(resetIdempotencyKey("u1", t), resetIdempotencyKey("u1", t + 20_000));
  assertEquals(resetIdempotencyKey("u1", t) === resetIdempotencyKey("u1", t + 60_000), false);
  assertEquals(resetIdempotencyKey("u1", t) === resetIdempotencyKey("u2", t), false);
});
