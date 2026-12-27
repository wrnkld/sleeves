/// <reference types="npm:@types/react@18.3.1" />
import type * as React from 'npm:react@18.3.1'
import { template as welcome } from './welcome.tsx'
import { template as onboarding } from './onboarding.tsx'

export interface TemplateEntry {
  // deno-lint-ignore no-explicit-any
  component: React.ComponentType<any>
  // deno-lint-ignore no-explicit-any
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  // deno-lint-ignore no-explicit-any
  previewData?: Record<string, any>
  /** Fixed recipient; overrides the caller's recipientEmail. */
  to?: string
}

/** Every app email Sleeves sends through Lovable email. */
export const TEMPLATES: Record<string, TemplateEntry> = {
  welcome,
  onboarding,
}
