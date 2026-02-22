import { next } from "@vercel/edge";

const BOT_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|WhatsApp|Discordbot|TelegramBot|Embedly|Quora|Pinterest|Slack|vkShare|redditbot|Applebot|Google-InspectionTool/i;

const SHAREABLE_ROUTES = ["/album/"];

export default function middleware(request: Request) {
  const ua = request.headers.get("user-agent") || "";
  const url = new URL(request.url);

  // Only intercept shareable routes for bots
  const isShareable = SHAREABLE_ROUTES.some((r) => url.pathname.startsWith(r));
  if (!isShareable || !BOT_PATTERN.test(ua)) {
    return next();
  }

  // Extract slug from /album/:slug
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return next();

  const type = parts[0]; // "album"
  const slug = parts.slice(1).join("/");

  const edgeFnUrl = `https://gxfyocrbevpevjisesio.supabase.co/functions/v1/share?type=${type}&slug=${encodeURIComponent(slug)}`;

  return fetch(edgeFnUrl, {
    headers: {
      "User-Agent": ua,
    },
  });
}

export const config = {
  matcher: ["/album/:path*"],
};
