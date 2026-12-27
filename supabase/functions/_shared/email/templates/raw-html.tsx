import * as React from "npm:react@18.3.1";
import { Body, Head, Html, Link, Text } from "npm:@react-email/components@0.0.22";
import { FONT_FAMILY, styles } from "./layout.tsx";

/** Admin-written HTML (announcements and one-off emails), sent as written plus an optional unsubscribe footer. */
export function RawHtmlEmail({ html, unsubscribeUrl }: { html: string; unsubscribeUrl?: string }) {
  return (
    <Html lang="en">
      <Head />
      <Body style={styles.body}>
        <div dangerouslySetInnerHTML={{ __html: html }} />
        {unsubscribeUrl ? (
          <div style={{ maxWidth: "600px", margin: "0 auto", padding: "0 20px 40px", fontFamily: FONT_FAMILY }}>
            <Text style={{ fontSize: "13px", lineHeight: "1.6", color: "#6b7280", margin: "0" }}>
              You're receiving this because you have a Sleeves account.{" "}
              <Link href={unsubscribeUrl} style={{ color: "#6b7280", textDecoration: "underline" }}>
                Unsubscribe
              </Link>{" "}
              from announcements.
            </Text>
          </div>
        ) : null}
      </Body>
    </Html>
  );
}
