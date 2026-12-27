/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Link, Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'

const buttonRow = { margin: '0 0 24px' }

interface EmailChangeEmailProps {
  siteName?: string
  oldEmail?: string
  email?: string
  newEmail?: string
  confirmationUrl: string
}

export const EmailChangeEmail = ({ oldEmail, email, newEmail, confirmationUrl }: EmailChangeEmailProps) => (
  <Layout preview="Confirm your new email for Sleeves.">
    <Text style={styles.heading}>Confirm your new email</Text>
    <Text style={styles.text}>
      We received a request to change your Sleeves email
      {oldEmail || email ? ` from ${oldEmail || email}` : ''}
      {newEmail ? ` to ${newEmail}` : ''}. Click the link below to confirm:
    </Text>
    <Text style={buttonRow}>
      <Link href={confirmationUrl} style={styles.button}>
        Confirm email
      </Link>
    </Text>
    <Text style={styles.muted}>If you didn't request this, please secure your account right away.</Text>
  </Layout>
)

export default EmailChangeEmail
