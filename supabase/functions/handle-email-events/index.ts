import { createEmailWebhookHandler } from 'npm:@lovable.dev/email-js@0.17.0'
import { createClient } from 'npm:@supabase/supabase-js@2.119.2'

// Keeps the app's own record of bounces, complaints and unsubscribes.
// This record is a view only: Lovable decides who can be emailed.

type Reason = 'bounce' | 'complaint' | 'unsubscribe'

const LOG: Record<Reason, { status: 'bounced' | 'complained' | 'suppressed'; message: string }> = {
  bounce: { status: 'bounced', message: 'Permanent bounce — email address is invalid or rejected' },
  complaint: { status: 'complained', message: 'Spam complaint — recipient marked email as spam' },
  unsubscribe: { status: 'suppressed', message: 'Recipient unsubscribed' },
}

async function record(
  event: { event_id: string; data: { recipient: string; message_id?: string | null } },
  reason: Reason,
): Promise<void> {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const email = event.data.recipient.toLowerCase()

  // Idempotent, so a redelivered event is safe.
  const { error: suppressError } = await supabase
    .from('suppressed_emails')
    .upsert({ email, reason, metadata: null }, { onConflict: 'email' })
  if (suppressError) {
    console.error('Failed to upsert suppressed email', {
      event_id: event.event_id,
      code: suppressError.code,
      message: suppressError.message,
    })
    throw new Error('Failed to write suppression')
  }

  const { error: logError } = await supabase.from('email_send_log').insert({
    message_id: event.data.message_id ?? null,
    template_name: 'system',
    recipient_email: email,
    status: LOG[reason].status,
    error_message: LOG[reason].message,
    metadata: null,
  })
  if (logError) {
    console.error('Failed to insert email_send_log', {
      event_id: event.event_id,
      code: logError.code,
      message: logError.message,
    })
    throw new Error('Failed to write send log')
  }
}

const handler = createEmailWebhookHandler({
  apiKey: Deno.env.get('LOVABLE_API_KEY')!,
  on: {
    'email.bounced': (event) => record(event, 'bounce'),
    'email.complaint': (event) => record(event, 'complaint'),
    'email.unsubscribed': (event) => record(event, 'unsubscribe'),
  },
})

Deno.serve((req) => handler(req))
