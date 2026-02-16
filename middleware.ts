import { next } from "@vercel/edge";

const BOT_UA =
  /Slackbot|facebookexternalhit|Twitterbot|LinkedInBot|Discordbot|WhatsApp|Googlebot|bingbot|yandex|Applebot|iMessageLinkPreview/i;

const SHARE_FN =
  "https://gxfyocrbevpevjisesio.supabase.co/functions/v1/share";

export default async function middleware(request: Request) {
  const ua = request.headers.get("user-agent") || "";

  if (!BOT_UA.test(ua)) {
    return next(); // normal user → SPA
  }

  const url = new URL(request.url);
  const slug = url.pathname.replace(/^\/album\//, "");

  if (!slug) return next();

  // Proxy the request to the share edge function
  const shareUrl = `${SHARE_FN}?slug=${encodeURIComponent(slug)}&type=album`;
  return fetch(shareUrl);
}

export const config = {
  matcher: ["/album/:path*"],
};
