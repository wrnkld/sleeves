import { assertEquals } from 'jsr:@std/assert@1'
import { accountIdempotencyKey, maySend } from './recipient-policy.ts'

const now = Date.parse('2026-12-27T12:00:00Z')
const fresh = { id: 'a', createdAt: '2026-12-27T11:50:00Z' }
const old = { id: 'a', createdAt: '2026-12-27T11:44:00Z' }
const base = { template: 'welcome', isService: false, callerId: null, now }

Deno.test('welcome goes to an account created in the last 15 minutes', () => {
  assertEquals(maySend({ ...base, account: fresh }), true)
})
Deno.test('welcome is refused for an older account', () => {
  assertEquals(maySend({ ...base, account: old }), false)
})
Deno.test('no email to an address without an account', () => {
  assertEquals(maySend({ ...base, account: null }), false)
})
Deno.test('onboarding only goes to the signed-in person themselves', () => {
  assertEquals(maySend({ ...base, template: 'onboarding', account: fresh }), false)
  assertEquals(maySend({ ...base, template: 'onboarding', callerId: 'b', account: fresh }), false)
  assertEquals(maySend({ ...base, template: 'onboarding', callerId: 'a', account: old }), true)
})
Deno.test('the backend may always send', () => {
  assertEquals(maySend({ ...base, template: 'onboarding', isService: true, account: null }), true)
})
Deno.test('one key per template per account', () => {
  assertEquals(accountIdempotencyKey('welcome', 'a'), 'welcome-a')
})
