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
    const { action, albumId, artistId, searchTerm, labelName } = await req.json();
    console.log('Apple Music API request:', { action, albumId, artistId, searchTerm, labelName });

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

      case 'searchByLabel': {
        // Search Apple Music for albums matching the label name,
        // then verify each album's recordLabel field matches.
        if (!labelName) {
          return new Response(
            JSON.stringify({ error: 'labelName is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const normalizedLabel = labelName.toLowerCase().trim();
        const verifiedAlbums: any[] = [];
        const seenIds = new Set<string>();
        const MAX_ALBUMS = 50;
        const BATCH_SIZE = 10;

        // Search for albums with the label name as search term
        // We'll request more than we need since not all will match
        const searchRes = await fetchWithTimeout(
          `${baseUrl}/catalog/us/search?term=${encodeURIComponent(labelName)}&types=albums&limit=25`,
          headers,
        );

        if (!searchRes.ok) {
          const errorText = await searchRes.text();
          console.error('Apple Music search error:', searchRes.status, errorText);
          return new Response(
            JSON.stringify({ error: `Search failed: ${searchRes.status}` }),
            { status: searchRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const searchData = await searchRes.json();
        const candidateAlbums = searchData.results?.albums?.data || [];

        // Process albums in batches to verify their recordLabel
        for (let i = 0; i < candidateAlbums.length && verifiedAlbums.length < MAX_ALBUMS; i += BATCH_SIZE) {
          const batch = candidateAlbums.slice(i, i + BATCH_SIZE);
          
          const detailPromises = batch.map(async (album: any) => {
            if (seenIds.has(album.id)) return null;
            
            try {
              const detailRes = await fetchWithTimeout(
                `${baseUrl}/catalog/us/albums/${album.id}`,
                headers,
                5000, // shorter timeout per album
              );
              
              if (!detailRes.ok) return null;
              
              const detailData = await detailRes.json();
              const albumDetail = detailData.data?.[0];
              const recordLabel = albumDetail?.attributes?.recordLabel;
              
              // Check if label matches (case-insensitive, partial match)
              if (recordLabel && recordLabel.toLowerCase().includes(normalizedLabel)) {
                return {
                  appleId: album.id,
                  albumTitle: albumDetail.attributes.name,
                  artistName: albumDetail.attributes.artistName,
                  year: albumDetail.attributes.releaseDate 
                    ? parseInt(albumDetail.attributes.releaseDate.substring(0, 4), 10) 
                    : null,
                  artworkUrl: albumDetail.attributes.artwork?.url
                    ?.replace('{w}', '600')
                    ?.replace('{h}', '600'),
                  recordLabel: recordLabel,
                };
              }
              return null;
            } catch {
              return null;
            }
          });

          const results = await Promise.all(detailPromises);
          for (const album of results) {
            if (album && !seenIds.has(album.appleId) && verifiedAlbums.length < MAX_ALBUMS) {
              seenIds.add(album.appleId);
              verifiedAlbums.push(album);
            }
          }
        }

        console.log(`searchByLabel: Found ${verifiedAlbums.length} verified albums for "${labelName}"`);

        return new Response(JSON.stringify({ albums: verifiedAlbums }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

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
