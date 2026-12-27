/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Link, Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'

const buttonRow = { margin: '0 0 24px' }

interface InviteEmailProps {
  siteName?: string
  siteUrl?: string
  confirmationUrl: string
}

export const InviteEmail = ({ confirmationUrl }: InviteEmailProps) => (
  <Layout preview="You've been invited to Sleeves.">
    <Text style={styles.heading}>You've been invited to Sleeves</Text>
    <Text style={styles.text}>Track albums, make lists, and follow friends. Click the link below to join:</Text>
    <Text style={buttonRow}>
      <Link href={confirmationUrl} style={styles.button}>
        Join Sleeves
      </Link>
    </Text>
    <Text style={styles.muted}>If you weren't expecting this, you can safely ignore this email.</Text>
  </Layout>
)

export default InviteEmail
