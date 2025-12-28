import { supabase } from "@/integrations/supabase/client";

/**
 * Get album by slug
 */
export async function getAlbumBySlug(slug: string) {
  const { data, error } = await supabase
    .from("albums")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Get album slug by Apple Music ID
 */
export async function getAlbumSlugByAppleMusicId(appleMusicId: string) {
  const { data, error } = await supabase
    .from("albums")
    .select("slug")
    .eq("apple_music_id", appleMusicId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * Create a new album in the database
 */
export async function createAlbum(album: {
  apple_music_id: string;
  artist_name: string;
  album_title: string;
  year?: number;
  artwork_url?: string;
}) {
  // Generate slug
  const { data: slug } = await supabase.rpc('generate_album_slug', {
    artist_name: album.artist_name,
    album_title: album.album_title
  });

  const { data, error } = await supabase
    .from("albums")
    .insert({
      apple_music_id: album.apple_music_id,
      artist_name: album.artist_name,
      album_title: album.album_title,
      year: album.year,
      artwork_url: album.artwork_url,
      slug: slug || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

