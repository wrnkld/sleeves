import { assertEquals } from "jsr:@std/assert@1";
import { verifySignature } from "./signature.ts";

Deno.test("webhook requires a current, matching signature; accepts rotation signatures", async () => {
  // Local test-only key, never a provider credential.
  const bytes = new TextEncoder().encode("local-test-key-not-a-credential");
  const secret = "whsec_" + btoa(String.fromCharCode(...bytes));
  const timestamp = String(Math.floor(Date.now()/1000));
  const body = '{"type":"email.delivered"}';
  const key = await crypto.subtle.importKey("raw", bytes, {name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const mac = await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(`evt_test.${timestamp}.${body}`));
  const sig = btoa(String.fromCharCode(...new Uint8Array(mac)));
  assertEquals(await verifySignature(secret,"evt_test",timestamp,`v1,${sig}`,body),true);
  assertEquals(await verifySignature(secret,"evt_test",timestamp,`v1,wrong v1,${sig}`,body),true);
  assertEquals(await verifySignature(secret,"evt_test",timestamp,`v1,${sig}`,body+" "),false);
  assertEquals(await verifySignature(secret,"evt_other",timestamp,`v1,${sig}`,body),false);
  assertEquals(await verifySignature(secret,"evt_test","1",`v1,${sig}`,body),false);
});
