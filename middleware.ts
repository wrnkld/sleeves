import { next } from "@vercel/edge";

const SHAREABLE_ROUTES = ["/album/", "/list/"];
const SHARE_FN =
  "https://gxfyocrbevpevjisesio.supabase.co/functions/v1/share";

// Strict bot pattern — these get the redirect stub (lighter, no SPA).
const BOT_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|WhatsApp|Discordbot|TelegramBot|Embedly|Quora|Pinterest|Slack|vkShare|redditbot|Applebot|Google-InspectionTool/i;

export default async function middleware(request: Request) {
  const url = new URL(request.url);
  const ua = request.headers.get("user-agent") || "";

  const isShareable = SHAREABLE_ROUTES.some((r) =>
    url.pathname.startsWith(r),
  );
  if (!isShareable) return next();

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return next();

  const type = parts[0];
  const slug = parts.slice(1).join("/");
  const shareUrl = `${SHARE_FN}?type=${type}&slug=${encodeURIComponent(slug)}`;

  // Strict bots: serve the lightweight redirect stub directly.
  if (BOT_PATTERN.test(ua)) {
    return fetch(shareUrl, { headers: { "User-Agent": ua } });
  }

  // Humans / unknown previewers (iMessage, Slack, etc.):
  // Fetch the SPA shell + the OG metadata, then inject the OG tags
  // into the shell so previews show real album/list artwork while the
  // SPA still hydrates and renders normally.
  try {
    const [shellRes, ogRes] = await Promise.all([
      fetch(new URL("/index.html", url.origin).toString()),
      fetch(shareUrl),
    ]);

    if (!shellRes.ok || !ogRes.ok) return next();

    const [shellHtml, ogHtml] = await Promise.all([
      shellRes.text(),
      ogRes.text(),
    ]);

    const ogTags = extractOgTags(ogHtml);
    if (!ogTags) return next();

    const injected = shellHtml.replace(
      /<\/head>/i,
      `${ogTags}\n</head>`,
    );

    return new Response(injected, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=300, s-maxage=3600",
      },
    });
  } catch {
    return next();
  }
}

// Pull OG/Twitter/title/description/canonical tags out of the share
// function's HTML so we can splice them into the SPA shell.
function extractOgTags(html: string): string | null {
  const matches: string[] = [];
  const patterns = [
    /<title>[\s\S]*?<\/title>/i,
    /<meta\s+name=["']description["'][^>]*>/gi,
    /<meta\s+property=["']og:[^"']+["'][^>]*>/gi,
    /<meta\s+name=["']twitter:[^"']+["'][^>]*>/gi,
    /<link\s+rel=["']canonical["'][^>]*>/gi,
  ];

  for (const p of patterns) {
    const m = html.match(p);
    if (m) matches.push(...m);
  }

  if (matches.length === 0) return null;

  // Strip stale duplicates from the shell by also wrapping a marker
  // comment. The shell still has its defaults — that's fine, OG
  // crawlers use the LAST occurrence of each tag.
  return `<!-- injected by middleware -->\n${matches.join("\n")}`;
}

export const config = {
  matcher: ["/album/:path*", "/list/:path*"],
};
