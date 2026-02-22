import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SITE_URL = "https://www.sleeves.app";
const SITE_NAME = "Sleeves";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const slug = url.searchParams.get("slug");
  const type = url.searchParams.get("type") || "album"; // future: list, profile

  if (!slug) {
    return new Response("Missing slug", { status: 400, headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  let title = SITE_NAME;
  let description = "Track and share the music you love";
  let imageUrl = "";
  let canonicalPath = "/";

  if (type === "album") {
    const { data: album } = await supabase
      .from("albums")
      .select("album_title, artist_name, year, artwork_url, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (album) {
      title = `${album.album_title} by ${album.artist_name}`;
      description = album.year
        ? `${album.album_title} (${album.year}) by ${album.artist_name} — on ${SITE_NAME}`
        : `${album.album_title} by ${album.artist_name} — on ${SITE_NAME}`;
      if (album.artwork_url) {
        imageUrl = album.artwork_url
          .replace("{w}", "1200")
          .replace("{h}", "1200")
          .replace(/\/\d+x\d+bb\./, "/1200x1200bb.");
      }
      canonicalPath = `/album/${album.slug}`;
    } else {
      canonicalPath = `/album/${slug}`;
    }
  } else if (type === "list") {
    const { data: list } = await supabase
      .from("lists")
      .select("id, title, slug, profiles(username)")
      .eq("slug", slug)
      .maybeSingle();

    if (list) {
      const ownerName = (list.profiles as any)?.username;
      title = ownerName ? `${list.title} by ${ownerName}` : list.title;
      description = `${list.title} — a list on ${SITE_NAME}`;
      canonicalPath = `/list/${list.slug}`;

      // Fetch first album artwork for OG image
      const { data: firstItem } = await supabase
        .from("list_items")
        .select("albums(artwork_url)")
        .eq("list_id", list.id)
        .order("position", { ascending: true })
        .limit(1)
        .maybeSingle();

      const artworkUrl = (firstItem as any)?.albums?.artwork_url;
      if (artworkUrl) {
        imageUrl = artworkUrl
          .replace("{w}", "1200")
          .replace("{h}", "1200")
          .replace(/\/\d+x\d+bb\./, "/1200x1200bb.");
      }
    } else {
      canonicalPath = `/list/${slug}`;
    }
  }

  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  // Serve HTML with OG tags + instant redirect for humans
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />

  <!-- Open Graph -->
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="music.album" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  ${imageUrl ? `<meta property="og:image" content="${escapeHtml(imageUrl)}" />` : ""}
  <meta property="og:site_name" content="${SITE_NAME}" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="${imageUrl ? "summary_large_image" : "summary"}" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  ${imageUrl ? `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />` : ""}

  <!-- Redirect humans to the real page -->
  <meta http-equiv="refresh" content="0;url=${escapeHtml(canonicalUrl)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
</head>
<body>
  <p>Redirecting to <a href="${escapeHtml(canonicalUrl)}">${escapeHtml(title)}</a>...</p>
  <script>window.location.replace(${JSON.stringify(canonicalUrl)});</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      ...corsHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
