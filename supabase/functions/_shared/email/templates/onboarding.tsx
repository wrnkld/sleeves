import * as React from "npm:react@18.3.1";
import { Text } from "npm:@react-email/components@0.0.22";
import { Layout, styles } from "./layout.tsx";

const tips: [string, string][] = [
  ["Rate albums", "Rate and review albums you've listened to"],
  ["Mark as Current", "Keep track of what you're spinning right now"],
  ["Create lists", "Organize albums into themed collections"],
  ["Follow friends", "See what others are listening to in your feed"],
];

export function OnboardingEmail({ username }: { username?: string }) {
  return (
    <Layout preview="A few tips to get started">
      <Text style={styles.heading}>A few tips to get started</Text>
      <Text style={styles.text}>Hey{username ? ` ${username}` : ""},</Text>
      <Text style={styles.text}>Here's how to make the most of Sleeves:</Text>
      <ul style={{ fontSize: "16px", lineHeight: "1.8", color: "#374151", margin: "0 0 24px", paddingLeft: "20px" }}>
        {tips.map(([title, body]) => (
          <li key={title}>
            <strong>{title}</strong> — {body}
          </li>
        ))}
      </ul>
    </Layout>
  );
}
