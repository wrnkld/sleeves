import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import * as jose from "https://deno.land/x/jose@v4.14.4/index.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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

      case 'search':
        // Search for albums, artists, and songs (songs include album relationships)
        response = await fetch(
          `${baseUrl}/catalog/us/search?term=${encodeURIComponent(searchTerm)}&types=albums,artists,songs&limit=25&include[songs]=albums`,
          { headers }
        );
        break;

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
