import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { renderTemplate, TEMPLATES } from "./registry.ts";

Deno.test("every template renders html and plain text", async () => {
  const props: Record<string, Record<string, unknown>> = {
    welcome: { username: "lou" },
    onboarding: { username: "lou" },
    "password-reset": { resetLink: "https://sleeves.app/reset-password?token=abc" },
    custom: { subject: "Hi", html: "<p>Hello</p>" },
    broadcast: { subject: "News", html: "<p>Big news</p>", unsubscribeUrl: "https://sleeves.app/unsubscribe?token=t" },
  };
  for (const name of Object.keys(TEMPLATES)) {
    const out = await renderTemplate(name, props[name]);
    assert(out.subject.length > 0, name);
    assert(out.html.includes("<html"), name);
    assert(out.text.length > 0, name);
  }
});

Deno.test("password reset keeps its subject, link and expiry copy", async () => {
  const out = await renderTemplate("password-reset", { resetLink: "https://sleeves.app/reset-password?token=abc" });
  assertEquals(out.subject, "Reset your password");
  assertStringIncludes(out.html, "https://sleeves.app/reset-password?token=abc");
  assertStringIncludes(out.html, "This link expires in 1 hour");
});

Deno.test("announcements carry an unsubscribe link, one-off emails do not", async () => {
  const b = await renderTemplate("broadcast", { subject: "News", html: "<p>x</p>", unsubscribeUrl: "https://sleeves.app/unsubscribe?token=t" });
  assertStringIncludes(b.html, "https://sleeves.app/unsubscribe?token=t");
  const c = await renderTemplate("custom", { subject: "Hi", html: "<p>x</p>" });
  assertEquals(c.html.includes("Unsubscribe"), false);
});
