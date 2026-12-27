/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Link, Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'

const buttonRow = { margin: '0 0 24px' }

interface RecoveryEmailProps {
  siteName?: string
  confirmationUrl: string
}

export const RecoveryEmail = ({ confirmationUrl }: RecoveryEmailProps) => (
  <Layout preview="Choose a new Sleeves password. This link expires in 1 hour.">
    <Text style={styles.heading}>Reset your password</Text>
    <Text style={styles.text}>
      We received a request to reset your password. Click the link below to choose a new one:
    </Text>
    <Text style={buttonRow}>
      <Link href={confirmationUrl} style={styles.button}>
        Reset password
      </Link>
    </Text>
    <Text style={styles.muted}>
      This link expires in 1 hour. If you didn't request this, you can safely ignore this email.
    </Text>
  </Layout>
)

export default RecoveryEmail
