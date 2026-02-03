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

        const stopwords = new Set([
          'records', 'record', 'recordings', 'recording', 'music', 'label',
          'ltd', 'limited', 'inc', 'llc', 'co', 'company',
        ]);

        const tokenize = (value: string) => {
          return value
            .toLowerCase()
            .replace(/[^a-z0-9\s]+/g, ' ')
            .split(/\s+/)
            .map((t) => t.trim())
            .filter(Boolean)
            .filter((t) => !stopwords.has(t));
        };

        const queryTokens = tokenize(labelName);
        const querySet = new Set(queryTokens);
        const simplifiedQuery = queryTokens.join(' ').trim();

        // Use multiple search terms; Apple Music search doesn't truly support "browse by record label",
        // so this is best-effort.
        const searchTerms = Array.from(
          new Set([labelName.trim(), simplifiedQuery].filter((t) => t.length >= 2))
        );

        const verifiedAlbums: any[] = [];
        const seenIds = new Set<string>();
        const MAX_ALBUMS = 50;
        const BATCH_SIZE = 10;

        // Gather candidates from one or more search terms.
        const candidates: any[] = [];
        for (const term of searchTerms) {
          const searchRes = await fetchWithTimeout(
            `${baseUrl}/catalog/us/search?term=${encodeURIComponent(term)}&types=albums&limit=25`,
            headers,
          );

          if (!searchRes.ok) {
            const errorText = await searchRes.text();
            console.error('Apple Music search error:', searchRes.status, errorText);
            continue;
          }

          const searchData = await searchRes.json();
          const termCandidates = searchData.results?.albums?.data || [];
          candidates.push(...termCandidates);
        }

        // Unique candidates by album id.
        const candidateAlbums = candidates.filter((a: any) => a?.id);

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

              const recordTokens = recordLabel ? tokenize(recordLabel) : [];
              const recordSet = new Set(recordTokens);

              const subset = (a: string[], bSet: Set<string>) => a.length > 0 && a.every((t) => bSet.has(t));
              const matchesTokens = subset(queryTokens, recordSet) || subset(recordTokens, querySet);
              
              // Check if label matches (token-based, ignores "Records" etc.)
              if (recordLabel && matchesTokens) {
                const artworkUrlRaw = albumDetail.attributes.artwork?.url;
                const artworkUrl = artworkUrlRaw
                  ? artworkUrlRaw.includes('{w}x{h}')
                    ? artworkUrlRaw.replace('{w}x{h}', '600x600')
                    : artworkUrlRaw.replace('{w}', '600').replace('{h}', '600')
                  : undefined;

                return {
                  appleId: album.id,
                  albumTitle: albumDetail.attributes.name,
                  artistName: albumDetail.attributes.artistName,
                  year: albumDetail.attributes.releaseDate 
                    ? parseInt(albumDetail.attributes.releaseDate.substring(0, 4), 10) 
                    : null,
                  artworkUrl,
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

        console.log(`searchByLabel: Found ${verifiedAlbums.length} verified albums for "${labelName}" (terms: ${searchTerms.join(' | ')})`);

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
