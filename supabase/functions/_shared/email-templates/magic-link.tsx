/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Link, Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'

const buttonRow = { margin: '0 0 24px' }

interface MagicLinkEmailProps {
  siteName?: string
  confirmationUrl: string
}

export const MagicLinkEmail = ({ confirmationUrl }: MagicLinkEmailProps) => (
  <Layout preview="Your sign-in link for Sleeves.">
    <Text style={styles.heading}>Sign in to Sleeves</Text>
    <Text style={styles.text}>Click the link below to sign in:</Text>
    <Text style={buttonRow}>
      <Link href={confirmationUrl} style={styles.button}>
        Sign in
      </Link>
    </Text>
    <Text style={styles.muted}>
      This link expires shortly. If you didn't request this, you can safely ignore this email.
    </Text>
  </Layout>
)

export default MagicLinkEmail
