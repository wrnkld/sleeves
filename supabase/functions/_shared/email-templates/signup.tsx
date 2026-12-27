/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Link, Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'

const buttonRow = { margin: '0 0 24px' }

interface SignupEmailProps {
  siteName?: string
  siteUrl?: string
  recipient?: string
  confirmationUrl: string
}

export const SignupEmail = ({ recipient, confirmationUrl }: SignupEmailProps) => (
  <Layout preview="Confirm your email to start using Sleeves.">
    <Text style={styles.heading}>Confirm your email</Text>
    <Text style={styles.text}>
      Thank you for joining Sleeves. Confirm {recipient || 'your email address'} to get started:
    </Text>
    <Text style={buttonRow}>
      <Link href={confirmationUrl} style={styles.button}>
        Confirm email
      </Link>
    </Text>
    <Text style={styles.muted}>If you didn't create an account, you can safely ignore this email.</Text>
  </Layout>
)

export default SignupEmail
