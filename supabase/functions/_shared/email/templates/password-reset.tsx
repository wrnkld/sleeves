import * as React from "npm:react@18.3.1";
import { Link, Text } from "npm:@react-email/components@0.0.22";
import { Layout, styles } from "./layout.tsx";

export function PasswordResetEmail({ resetLink }: { resetLink: string }) {
  return (
    <Layout preview="Choose a new Sleeves password. This link expires in 1 hour.">
      <Text style={styles.heading}>Reset your password</Text>
      <Text style={styles.text}>
        We received a request to reset your password. Click the link below to choose a new one:
      </Text>
      <Text style={{ margin: "0 0 24px" }}>
        <Link href={resetLink} style={styles.button}>
          Reset password
        </Link>
      </Text>
      <Text style={styles.muted}>
        This link expires in 1 hour. If you didn't request this, you can safely ignore this email.
      </Text>
    </Layout>
  );
}
