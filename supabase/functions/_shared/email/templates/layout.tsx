/// <reference types="npm:@types/react@18.3.12" />
import * as React from "npm:react@18.3.1";
import { Body, Container, Head, Html, Preview, Text } from "npm:@react-email/components@0.0.22";

export const FONT_FAMILY = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const styles = {
  body: { margin: "0", padding: "0", backgroundColor: "#ffffff", fontFamily: FONT_FAMILY },
  container: { maxWidth: "600px", margin: "0 auto", padding: "40px 20px", fontFamily: FONT_FAMILY, fontSize: "16px" },
  heading: { fontSize: "16px", lineHeight: "1.6", fontWeight: 600, margin: "0 0 24px", color: "#000000" },
  text: { fontSize: "16px", lineHeight: "1.6", color: "#374151", margin: "0 0 16px" },
  muted: { fontSize: "16px", lineHeight: "1.6", color: "#6b7280", margin: "0 0 16px" },
  signature: { fontSize: "16px", lineHeight: "1.6", color: "#6b7280", margin: "0" },
  button: {
    display: "inline-block",
    backgroundColor: "#18181b",
    color: "#ffffff",
    padding: "12px 24px",
    textDecoration: "none",
    borderRadius: "6px",
    fontWeight: 500,
    fontSize: "16px",
  },
} as const;

export function Layout({ preview, children }: { preview: string; children: React.ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {children}
          <Text style={styles.signature}>— Sleeves</Text>
        </Container>
      </Body>
    </Html>
  );
}
