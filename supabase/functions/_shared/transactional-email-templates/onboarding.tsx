/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Text } from 'npm:@react-email/components@0.0.22'
import { Layout, styles } from '../email/templates/layout.tsx'
import type { TemplateEntry } from './registry.ts'

interface Props {
  username?: string
}

const tips: [string, string][] = [
  ['Rate albums', "Rate and review albums you've listened to"],
  ['Mark as Current', "Keep track of what you're spinning right now"],
  ['Create lists', 'Organize albums into themed collections'],
  ['Follow friends', 'See what others are listening to in your feed'],
]

const OnboardingEmail = ({ username }: Props) => (
  <Layout preview="A few tips to get started">
    <Text style={styles.heading}>A few tips to get started</Text>
    <Text style={styles.text}>Hey{username ? ` ${username}` : ''},</Text>
    <Text style={styles.text}>Here's how to make the most of Sleeves:</Text>
    <ul style={{ fontSize: '16px', lineHeight: '1.8', color: '#374151', margin: '0 0 24px', paddingLeft: '20px' }}>
      {tips.map(([title, body]) => (
        <li key={title}>
          <strong>{title}</strong> — {body}
        </li>
      ))}
    </ul>
  </Layout>
)

export const template = {
  component: OnboardingEmail,
  subject: 'Getting started with Sleeves',
  displayName: 'Getting started',
  previewData: { username: 'matthew' },
} satisfies TemplateEntry
