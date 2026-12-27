/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'

interface ReauthenticationEmailProps {
  token: string
}

const code = { fontFamily: 'Courier, monospace', fontSize: '24px', fontWeight: 600, color: '#000000', margin: '0 0 24px' }

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Layout preview="Your Sleeves verification code.">
    <Text style={styles.heading}>Your verification code</Text>
    <Text style={styles.text}>Use the code below to confirm it's you:</Text>
    <Text style={code}>{token}</Text>
    <Text style={styles.muted}>
      This code expires shortly. If you didn't request this, you can safely ignore this email.
    </Text>
  </Layout>
)

export default ReauthenticationEmail
