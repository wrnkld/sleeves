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
        // Apple Music search API appears to ignore per-type limits like limit[artists].
        // To reliably fetch more artists, we query artists separately.
        const encodedTerm = encodeURIComponent(searchTerm);

        const albumsSongsUrl = `${baseUrl}/catalog/us/search?term=${encodedTerm}&types=albums,songs&limit=25`;
        const artistsUrl = `${baseUrl}/catalog/us/search?term=${encodedTerm}&types=artists&limit=50`;

        const [albumsSongsResponse, artistsResponse] = await Promise.all([
          fetch(albumsSongsUrl, { headers }),
          fetch(artistsUrl, { headers }),
        ]);

        if (!albumsSongsResponse.ok) {
          console.error('Apple Music search (albums/songs) error:', albumsSongsResponse.status);
          return new Response(
            JSON.stringify({ error: `Apple Music API error: ${albumsSongsResponse.status}` }),
            { status: albumsSongsResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (!artistsResponse.ok) {
          console.error('Apple Music search (artists) error:', artistsResponse.status);
          return new Response(
            JSON.stringify({ error: `Apple Music API error: ${artistsResponse.status}` }),
            { status: artistsResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const albumsSongsData = await albumsSongsResponse.json();
        const artistsData = await artistsResponse.json();

        const albumResults = albumsSongsData.results?.albums?.data || [];
        const songResults = albumsSongsData.results?.songs?.data || [];
        const artistResults = artistsData.results?.artists || { data: [] };

        console.log(
          `Apple Music search '${searchTerm}': albums=${albumResults.length} songs=${songResults.length} artists=${artistResults.data?.length || 0}`
        );

        const parseAlbumIdFromSongUrl = (url?: string): string | null => {
          if (!url) return null;
          // Example: https://music.apple.com/us/album/frontwards/1589187341?i=1589187345
          const match = url.match(/\/album\/[^/]+\/(\d+)(?:\?|$)/);
          return match?.[1] ?? null;
        };

        // Build album stubs from song results (deduplicated)
        const songAlbumMap: Record<string, any> = {};

        for (const song of songResults) {
          const albumIdFromRelationship = song.relationships?.albums?.data?.[0]?.id as string | undefined;
          const albumIdFromUrl = parseAlbumIdFromSongUrl(song.attributes?.url);
          const albumId = albumIdFromRelationship || albumIdFromUrl;

          if (!albumId) continue;
          if (songAlbumMap[albumId]) continue;

          songAlbumMap[albumId] = {
            id: albumId,
            type: 'albums',
            attributes: {
              artistName: song.attributes?.artistName,
              name: song.attributes?.albumName,
              releaseDate: song.attributes?.releaseDate,
              artwork: song.attributes?.artwork,
            },
          };
        }

        // Merge: existing albums + albums from songs (deduplicated)
        const existingAlbumIds = new Set(albumResults.map((a: any) => a.id));
        const mergedAlbums = [...albumResults];

        for (const [albumId, albumInfo] of Object.entries(songAlbumMap)) {
          if (!existingAlbumIds.has(albumId)) mergedAlbums.push(albumInfo);
        }

        return new Response(
          JSON.stringify({
            results: {
              albums: { data: mergedAlbums },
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
