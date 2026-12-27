import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { renderTemplate, TEMPLATES } from "./registry.ts";

Deno.test("announcements are the only email left on the Resend queue", () => {
  assertEquals(Object.keys(TEMPLATES), ["broadcast"]);
});

Deno.test("an announcement renders html and plain text with its unsubscribe link", async () => {
  const out = await renderTemplate("broadcast", { subject: "News", html: "<p>Big news</p>", unsubscribeUrl: "https://sleeves.app/unsubscribe?token=t" });
  assertEquals(out.subject, "News");
  assert(out.html.includes("<html"));
  assert(out.text.length > 0);
  assertStringIncludes(out.html, "https://sleeves.app/unsubscribe?token=t");
});
