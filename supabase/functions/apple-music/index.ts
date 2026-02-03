import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import * as jose from "https://deno.land/x/jose@v4.14.4/index.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const APPLE_API_TIMEOUT_MS = 9_000;

async function fetchWithTimeout(url: string, headers: Record<string, string>, timeoutMs = APPLE_API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      headers,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

let cachedSigningKey: jose.KeyLike | null = null;
let cachedToken: string | null = null;
let cachedTokenExpiresAtMs = 0;

async function generateAppleMusicToken(): Promise<string> {
  const teamId = Deno.env.get('APPLE_TEAM_ID');
  const keyId = Deno.env.get('APPLE_KEY_ID');
  const privateKey = Deno.env.get('APPLE_PRIVATE_KEY');

  if (!teamId || !keyId || !privateKey) {
    throw new Error('Apple Music API credentials not configured');
  }

  // If we still have a valid token, reuse it (saves CPU + latency).
  if (cachedToken && Date.now() < cachedTokenExpiresAtMs - 60_000) {
    return cachedToken;
  }

  // Parse/import the private key once per warm instance.
  if (!cachedSigningKey) {
    cachedSigningKey = await jose.importPKCS8(privateKey, 'ES256');
  }

  // Create JWT token
  const token = await new jose.SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: keyId })
    .setIssuer(teamId)
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(cachedSigningKey);

  cachedToken = token;
  cachedTokenExpiresAtMs = Date.now() + 12 * 60 * 60 * 1000;

  return token;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, albumId, artistId, searchTerm } = await req.json();
    console.log('Apple Music API request:', { action, albumId, artistId, searchTerm });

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
        response = await fetchWithTimeout(
          `${baseUrl}/catalog/us/albums/${albumId}?include=tracks&extend=editorialNotes`,
          headers,
        );
        break;

      case 'getArtist':
        // Fetch artist details
        response = await fetchWithTimeout(
          `${baseUrl}/catalog/us/artists/${artistId}?include=albums&extend=editorialNotes`,
          headers,
        );
        break;

      case 'getArtistAlbums':
        // Fetch all albums by artist
        response = await fetchWithTimeout(
          `${baseUrl}/catalog/us/artists/${artistId}/albums?limit=100`,
          headers,
        );
        break;

      case 'getArtistPage': {
        // Fetch artist details + albums in a SINGLE function invocation.
        // This avoids double cold-start and improves artist page performance.
        const artistUrl = `${baseUrl}/catalog/us/artists/${artistId}?include=albums&extend=editorialNotes`;
        const albumsUrl = `${baseUrl}/catalog/us/artists/${artistId}/albums?limit=100`;

        const [artistRes, albumsRes] = await Promise.all([
          fetchWithTimeout(artistUrl, headers),
          fetchWithTimeout(albumsUrl, headers),
        ]);

        if (!artistRes.ok) {
          const errorText = await artistRes.text();
          console.error('Apple Music API error (getArtistPage/artist):', artistRes.status, errorText);
          return new Response(
            JSON.stringify({ error: `Apple Music API error: ${artistRes.status}`, details: errorText }),
            { status: artistRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Albums 404 is common for some artists; treat as empty.
        let albumsJson: any = { data: [] };
        if (albumsRes.ok) {
          albumsJson = await albumsRes.json();
        } else if (albumsRes.status !== 404) {
          const errorText = await albumsRes.text();
          console.error('Apple Music API error (getArtistPage/albums):', albumsRes.status, errorText);
          return new Response(
            JSON.stringify({ error: `Apple Music API error: ${albumsRes.status}`, details: errorText }),
            { status: albumsRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const artistJson = await artistRes.json();

        return new Response(JSON.stringify({ artist: artistJson, albums: albumsJson }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'search':
        // Search for albums, artists, and songs (songs include album relationships)
        response = await fetchWithTimeout(
          `${baseUrl}/catalog/us/search?term=${encodeURIComponent(searchTerm)}&types=albums,artists,songs&limit=25&include[songs]=albums`,
          headers,
        );
        break;


      case 'topCharts':
        // Get top albums chart (without chart parameter, uses default)
        response = await fetchWithTimeout(
          `${baseUrl}/catalog/us/charts?types=albums&limit=25`,
          headers,
        );
        break;

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Apple Music API error:', response.status, errorText);
      
      // Handle 404 for artist albums - return empty data instead of error
      if (response.status === 404 && action === 'getArtistAlbums') {
        return new Response(JSON.stringify({ data: [] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      return new Response(
        JSON.stringify({ error: `Apple Music API error: ${response.status}`, details: errorText }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    data = await response.json();
    console.log('Apple Music API success:', action);

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in apple-music function:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
