import * as React from "npm:react@18.3.1";
import { Text } from "npm:@react-email/components@0.0.22";
import { Layout, styles } from "./layout.tsx";

export function WelcomeEmail({ username }: { username?: string }) {
  return (
    <Layout preview="Track albums, make lists, and follow friends.">
      <Text style={styles.heading}>Welcome to Sleeves</Text>
      <Text style={styles.text}>Hey{username ? ` ${username}` : ""},</Text>
      <Text style={styles.text}>Thank you for joining Sleeves. Track albums, make lists, and follow friends.</Text>
      <Text style={{ ...styles.text, margin: "0 0 24px" }}>Have fun!</Text>
    </Layout>
  );
}
