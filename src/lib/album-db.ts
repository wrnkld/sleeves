import { supabase } from "@/integrations/supabase/client";

interface AlbumData {
  appleId: string;
  artistName: string;
  albumTitle: string;
  year?: number | null;
  artworkUrl?: string | null;
}

/**
 * Ensures an album exists in the database. If it doesn't exist, creates it.
 * Returns the database UUID for the album, or null if creation failed.
 */
export async function ensureAlbumInDb(album: AlbumData): Promise<string | null> {
  // First, check if album already exists
  const { data: existing } = await supabase
    .from("albums")
    .select("id")
    .eq("apple_music_id", album.appleId)
    .maybeSingle();

  if (existing) {
    return existing.id;
  }

  // Generate slug and insert
  const { data: slug } = await supabase.rpc("generate_album_slug", {
    artist_name: album.artistName,
    album_title: album.albumTitle,
  });

  const { data: newAlbum, error } = await supabase
    .from("albums")
    .insert({
      apple_music_id: album.appleId,
      artist_name: album.artistName,
      album_title: album.albumTitle,
      year: album.year || null,
      artwork_url: album.artworkUrl || null,
      slug: slug || "",
    })
    .select("id")
    .single();

  if (error) {
    // Race condition: album was created by another request, fetch it
    const { data: raceExisting } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", album.appleId)
      .maybeSingle();

    return raceExisting?.id || null;
  }

  return newAlbum?.id || null;
}

/**
 * Gets the database ID for an album by its Apple Music ID.
 * Returns null if not found (doesn't create it).
 */
export async function getAlbumDbId(appleId: string): Promise<string | null> {
  const { data } = await supabase
    .from("albums")
    .select("id")
    .eq("apple_music_id", appleId)
    .maybeSingle();

  return data?.id || null;
}
