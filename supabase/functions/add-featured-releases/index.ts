import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate Apple Music JWT token
async function generateAppleMusicToken(): Promise<string> {
  const teamId = Deno.env.get("APPLE_TEAM_ID")!;
  const keyId = Deno.env.get("APPLE_KEY_ID")!;
  const privateKey = Deno.env.get("APPLE_PRIVATE_KEY")!;

  const header = { alg: "ES256", kid: keyId };
  const now = Math.floor(Date.now() / 1000);
  const payload = { iss: teamId, iat: now, exp: now + 15777000 };

  const encoder = new TextEncoder();
  const headerB64 = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const payloadB64 = btoa(JSON.stringify(payload)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const dataToSign = `${headerB64}.${payloadB64}`;

  const pemContents = privateKey.replace(/-----BEGIN PRIVATE KEY-----/, "").replace(/-----END PRIVATE KEY-----/, "").replace(/\s/g, "");
  const binaryKey = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));

  const cryptoKey = await crypto.subtle.importKey("pkcs8", binaryKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cryptoKey, encoder.encode(dataToSign));

  const signatureArray = new Uint8Array(signature);
  const signatureB64 = btoa(String.fromCharCode(...signatureArray)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

  return `${dataToSign}.${signatureB64}`;
}

// Search Apple Music for an album
async function searchAlbum(term: string, token: string): Promise<any | null> {
  const url = `https://api.music.apple.com/v1/catalog/us/search?term=${encodeURIComponent(term)}&types=albums&limit=1`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  
  if (!response.ok) return null;
  
  const data = await response.json();
  const album = data.results?.albums?.data?.[0];
  if (!album) return null;
  
  return {
    appleId: album.id,
    artistName: album.attributes.artistName,
    albumTitle: album.attributes.name,
    year: album.attributes.releaseDate ? new Date(album.attributes.releaseDate).getFullYear() : null,
    artworkUrl: album.attributes.artwork?.url?.replace("{w}", "600").replace("{h}", "600") || null,
  };
}

// Generate slug from artist and album name
function generateSlug(artistName: string, albumTitle: string): string {
  return `${artistName}-${albumTitle}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { searchTerms, secret } = await req.json();
    
    // Simple secret check to prevent abuse (not full auth)
    if (secret !== "curator2024") {
      return new Response(JSON.stringify({ error: "Invalid secret" }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    if (!Array.isArray(searchTerms) || searchTerms.length === 0) {
      return new Response(JSON.stringify({ error: "searchTerms array required" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = await generateAppleMusicToken();
    
    // Get current week's Monday
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    const weekDate = monday.toISOString().split('T')[0];

    const results: { term: string; success: boolean; error?: string }[] = [];
    let position = 0;

    // Get current max position
    const { data: posData } = await supabase
      .from("featured_releases")
      .select("position")
      .eq("week_date", weekDate)
      .order("position", { ascending: false })
      .limit(1);
    
    if (posData && posData.length > 0) {
      position = posData[0].position + 1;
    }

    for (const term of searchTerms) {
      try {
        const album = await searchAlbum(term, token);
        
        if (!album) {
          results.push({ term, success: false, error: "Not found in Apple Music" });
          continue;
        }

        // Check if album exists
        const { data: existing } = await supabase
          .from("albums")
          .select("id")
          .eq("apple_music_id", album.appleId)
          .maybeSingle();

        let albumId: string;

        if (existing) {
          albumId = existing.id;
        } else {
          // Insert new album
          const slug = generateSlug(album.artistName, album.albumTitle);
          const { data: newAlbum, error: insertErr } = await supabase
            .from("albums")
            .insert({
              apple_music_id: album.appleId,
              artist_name: album.artistName,
              album_title: album.albumTitle,
              year: album.year,
              artwork_url: album.artworkUrl,
              slug: slug,
            })
            .select("id")
            .single();

          if (insertErr) {
            results.push({ term, success: false, error: insertErr.message });
            continue;
          }
          albumId = newAlbum.id;
        }

        // Check if already featured this week
        const { data: existingFeatured } = await supabase
          .from("featured_releases")
          .select("id")
          .eq("album_id", albumId)
          .eq("week_date", weekDate)
          .maybeSingle();

        if (existingFeatured) {
          results.push({ term, success: true, error: "Already featured" });
          continue;
        }

        // Add to featured releases
        const { error: featuredErr } = await supabase
          .from("featured_releases")
          .insert({
            album_id: albumId,
            week_date: weekDate,
            position: position++,
          });

        if (featuredErr) {
          results.push({ term, success: false, error: featuredErr.message });
        } else {
          results.push({ term, success: true });
        }
      } catch (err) {
        results.push({ term, success: false, error: String(err) });
      }
    }

    return new Response(JSON.stringify({ results, weekDate }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
