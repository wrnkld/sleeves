import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import * as jose from "https://deno.land/x/jose@v4.14.4/index.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple in-memory rate limiting (per IP, per minute)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS_PER_IP = 50;
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || record.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  
  if (record.count >= MAX_REQUESTS_PER_IP) {
    return false;
  }
  
  record.count++;
  return true;
}

function getClientIP(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
         req.headers.get("x-real-ip") || 
         "unknown";
}

async function generateAppleMusicToken(): Promise<string> {
  const teamId = Deno.env.get('APPLE_TEAM_ID');
  const keyId = Deno.env.get('APPLE_KEY_ID');
  const privateKey = Deno.env.get('APPLE_PRIVATE_KEY');

  if (!teamId || !keyId || !privateKey) {
    throw new Error('Apple Music API credentials not configured');
  }

  // Parse the private key
  const key = await jose.importPKCS8(privateKey, 'ES256');

  // Create JWT token
  const token = await new jose.SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: keyId })
    .setIssuer(teamId)
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(key);

  return token;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Rate limiting check
  const clientIP = getClientIP(req);
  if (!checkRateLimit(clientIP)) {
    console.log("Rate limit exceeded for Apple Music API");
    return new Response(
      JSON.stringify({ error: "Too many requests. Please try again later." }),
      { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { action, albumId, artistId, searchTerm } = await req.json();
    console.log('Apple Music API request:', action);

    const token = await generateAppleMusicToken();
    const baseUrl = 'https://api.music.apple.com/v1';
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    let response;
    let data;

    switch (action) {
      case 'getAlbum':
        // Fetch album with editorial notes and tracks
        response = await fetch(
          `${baseUrl}/catalog/us/albums/${albumId}?include=tracks&extend=editorialNotes`,
          { headers }
        );
        break;

      case 'getArtist':
        // Fetch artist details
        response = await fetch(
          `${baseUrl}/catalog/us/artists/${artistId}?include=albums&extend=editorialNotes`,
          { headers }
        );
        break;

      case 'getArtistAlbums':
        // Fetch all albums by artist
        response = await fetch(
          `${baseUrl}/catalog/us/artists/${artistId}/albums?limit=100`,
          { headers }
        );
        break;

      case 'search': {
        // Apple Music search API can be finicky; keep requests simple and resilient.
        const encodedTerm = encodeURIComponent(searchTerm ?? "");

        const albumsUrl = `${baseUrl}/catalog/us/search?term=${encodedTerm}&types=albums&limit=25`;
        const artistsUrl = `${baseUrl}/catalog/us/search?term=${encodedTerm}&types=artists&limit=50`;

        const [albumsResponse, artistsResponse] = await Promise.all([
          fetch(albumsUrl, { headers }),
          fetch(artistsUrl, { headers }),
        ]);

        let albumsData: any = null;
        if (albumsResponse.ok) {
          albumsData = await albumsResponse.json();
        } else {
          const t = await albumsResponse.text();
          console.error('Apple Music search (albums) error:', albumsResponse.status, t);
        }

        // Artist search can fail for some queries; treat as empty rather than failing the whole request
        let artistsData: any = null;
        if (artistsResponse.ok) {
          artistsData = await artistsResponse.json();
        } else {
          const t = await artistsResponse.text();
          console.warn('Apple Music search (artists) error:', artistsResponse.status, t);
        }

        const albumResults = albumsData?.results?.albums?.data || [];
        const artistResults = artistsData?.results?.artists || { data: [] };

        console.log(
          `Apple Music search '${searchTerm}': albums=${albumResults.length} artists=${artistResults.data?.length || 0}`
        );

        return new Response(
          JSON.stringify({
            results: {
              albums: { data: albumResults },
              artists: artistResults,
            },
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }


      case 'topCharts':
        // Get top albums chart (without chart parameter, uses default)
        response = await fetch(
          `${baseUrl}/catalog/us/charts?types=albums&limit=25`,
          { headers }
        );
        break;

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    if (!response.ok) {
      console.error('Apple Music API error:', response.status);
      
      // Handle 404 for artist albums - return empty data instead of error
      if (response.status === 404 && action === 'getArtistAlbums') {
        return new Response(JSON.stringify({ data: [] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      return new Response(
        JSON.stringify({ error: `Apple Music API error: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    data = await response.json();
    console.log('Apple Music API success:', action);

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in apple-music function');
    return new Response(
      JSON.stringify({ error: 'An error occurred processing your request' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
