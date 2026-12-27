import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import type { EmailCategory } from "../policy.ts";
import { RawHtmlEmail } from "./raw-html.tsx";

type Props = Record<string, unknown>;

interface TemplateDef {
  category: EmailCategory;
  /** Props hold a secret (e.g. a reset link) and are wiped once the email is finished. */
  sensitive: boolean;
  subject: (props: Props) => string;
  // deno-lint-ignore no-explicit-any
  component: (props: any) => React.ReactElement;
}

/** Every email the Resend queue sends: admin announcements only. Account and app emails go through Lovable email. */
export const TEMPLATES: Record<string, TemplateDef> = {
  broadcast: { category: "broadcast", sensitive: false, subject: (p) => String(p.subject ?? ""), component: RawHtmlEmail },
};

export type TemplateName = keyof typeof TEMPLATES;

export async function renderTemplate(name: string, props: Props): Promise<{ subject: string; html: string; text: string }> {
  const def = TEMPLATES[name];
  if (!def) throw new Error(`Unknown email template: ${name}`);
  const subject = def.subject(props);
  if (!subject) throw new Error(`Template ${name} has no subject`);
  const element = React.createElement(def.component, props);
  const [html, text] = await Promise.all([renderAsync(element), renderAsync(element, { plainText: true })]);
  return { subject, html, text };
}
