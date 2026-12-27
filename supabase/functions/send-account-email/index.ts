import { createClient } from 'npm:@supabase/supabase-js@2.119.2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2.119.2/cors'
import { z } from 'npm:zod@3.23.8'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'
import { accountIdempotencyKey, maySend } from '../_shared/transactional-email-templates/recipient-policy.ts'

// Sends Sleeves' account emails (welcome, getting-started tips) through Lovable email.
// Who may trigger one is decided by recipient-policy.ts.

const BodySchema = z.object({
  templateName: z.enum(['welcome', 'onboarding']),
  recipientEmail: z.string().trim().email().max(320),
  // Honoured for backend callers only; everyone else gets the account's own values.
  idempotencyKey: z.string().min(1).max(200).optional(),
  templateData: z.record(z.unknown()).optional(),
})

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing required environment variables')
    return json({ error: 'Server configuration error' }, 500)
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
  const { templateName, recipientEmail } = parsed.data

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Who is asking: the backend, a signed-in person, or a signed-out visitor.
  const bearer = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  let isService = bearer === supabaseServiceKey
  let callerId: string | null = null
  if (!isService && bearer) {
    try {
      // The gateway (verify_jwt) has already checked this token's signature.
      const claims = JSON.parse(atob(bearer.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
      if (claims.role === 'service_role') isService = true
    } catch {
      // Not a JWT: treated as a signed-out visitor.
    }
    if (!isService) {
      const { data } = await supabase.auth.getUser(bearer)
      callerId = data?.user?.id ?? null
    }
  }

  let templateData: Record<string, unknown> = parsed.data.templateData ?? {}
  let idempotencyKey = parsed.data.idempotencyKey

  if (!isService) {
    const { data: rows, error: lookupError } = await supabase.rpc('get_auth_user_by_email', {
      p_email: recipientEmail,
    })
    if (lookupError) {
      console.error('Account lookup failed', { code: lookupError.code, message: lookupError.message })
      return json({ error: 'Failed to prepare email' }, 500)
    }
    const row = rows?.[0] as { id: string; created_at: string } | undefined
    const account = row ? { id: row.id, createdAt: row.created_at } : null
    if (!account || !maySend({ template: templateName, isService, callerId, account, now: Date.now() })) {
      // Same answer either way, so a visitor cannot learn which addresses have accounts.
      return json({ success: true })
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', account.id)
      .maybeSingle()
    templateData = { username: profile?.username ?? '' }
    idempotencyKey = accountIdempotencyKey(templateName, account.id)
  }

  // Keep the send history the app already had; a log row never decides the send result.
  const messageId = crypto.randomUUID()
  const log = async (status: 'sent' | 'suppressed' | 'failed', errorMessage?: string) => {
    const { error } = await supabase.from('email_send_log').insert({
      message_id: messageId,
      template_name: templateName,
      recipient_email: recipientEmail,
      status,
      error_message: errorMessage ?? null,
    })
    if (error) console.error('Failed to write email_send_log', { code: error.code, message: error.message })
  }

  try {
    const result = await sendTemplateEmail(templateName, recipientEmail, { templateData, idempotencyKey })
    if (result.sent) {
      await log('sent')
      return json(isService ? { success: true, sent: true } : { success: true })
    }
    if (result.reason === 'recipient_suppressed') {
      await log('suppressed')
      return json(isService ? { success: false, reason: 'email_suppressed' } : { success: true })
    }
    return json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Account email failed', { templateName, message })
    await log('failed', message.slice(0, 1000))
    return json({ error: 'Failed to send email' }, 500)
  }
})
