/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'
import type { TemplateEntry } from './registry.ts'

interface Props {
  username?: string
}

const WelcomeEmail = ({ username }: Props) => (
  <Layout preview="Track albums, make lists, and follow friends.">
    <Text style={styles.heading}>Welcome to Sleeves</Text>
    <Text style={styles.text}>Hey{username ? ` ${username}` : ''},</Text>
    <Text style={styles.text}>Thank you for joining Sleeves. Track albums, make lists, and follow friends.</Text>
    <Text style={{ ...styles.text, margin: '0 0 24px' }}>Have fun!</Text>
  </Layout>
)

export const template = {
  component: WelcomeEmail,
  subject: 'Welcome to Sleeves',
  displayName: 'Welcome',
  previewData: { username: 'matthew' },
} satisfies TemplateEntry
