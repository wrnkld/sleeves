/** A welcome email can only be requested for an account created in the last 15 minutes. */
export const WELCOME_WINDOW_MS = 15 * 60_000

export interface SendRequest {
  template: string
  /** The backend itself is calling (service credentials). */
  isService: boolean
  /** Signed-in caller, or null for a signed-out visitor. */
  callerId: string | null
  /** The account that owns the recipient address, or null when there is none. */
  account: { id: string; createdAt: string } | null
  now: number
}

/** Who may trigger an app email: the backend, the recipient themselves, or a brand-new sign-up's welcome. */
export function maySend(r: SendRequest): boolean {
  if (r.isService) return true
  if (!r.account) return false
  if (r.callerId === r.account.id) return true
  if (r.template === 'welcome') return r.now - Date.parse(r.account.createdAt) < WELCOME_WINDOW_MS
  return false
}

/** One email per template per account, so repeat requests never send twice. */
export function accountIdempotencyKey(template: string, accountId: string): string {
  return `${template}-${accountId}`
}
