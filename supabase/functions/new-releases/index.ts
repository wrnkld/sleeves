import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Fetching new releases from Apple Music RSS');
    
    const response = await fetch(
      'https://rss.marketingtools.apple.com/api/v2/us/music/new-releases/25/albums.json'
    );

    if (!response.ok) {
      console.error('Apple RSS API failed:', response.status);
      throw new Error('Apple RSS API request failed');
    }

    const data = await response.json();
    console.log('Fetched', data.feed.results.length, 'new releases');

    const albums = data.feed.results.map((item: any) => ({
      appleId: item.id,
      artistName: item.artistName,
      albumTitle: item.name,
      year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : undefined,
      artworkUrl: item.artworkUrl100?.replace('100x100', '600x600') || item.artworkUrl100,
    }));

    return new Response(JSON.stringify({ albums }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in new-releases function:', errorMessage);
    return new Response(JSON.stringify({ error: errorMessage, albums: [] }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
