import { supabase } from "@/integrations/supabase/client";
import { AlbumSearchResult } from "./apple-music";

/**
 * Creates an album in the database if it doesn't exist, then navigates to it.
 * 
 * This is a shared utility to avoid code duplication across Search, Artist, and Feed pages.
 * It handles the common pattern of:
 * 1. Checking if album exists in local cache
 * 2. Creating it if it doesn't exist (with slug generation)
 * 3. Navigating to the album page
 * 
 * @param album - Album data from Apple Music API or compatible object
 * @param navigate - Navigation function from react-router-dom
 * @param onError - Optional error callback (e.g., for showing toast notifications)
 * @returns Promise that resolves when navigation is complete
 * 
 * @example
 * ```tsx
 * await createOrNavigateToAlbum(albumData, navigate, (error) => {
 *   toast.error("Failed to save album");
 * });
 * ```
 */
export async function createOrNavigateToAlbum(
  album: AlbumSearchResult | { appleId: string; artistName: string; albumTitle: string; year?: number; artworkUrl?: string },
  navigate: (path: string) => void,
  onError?: (error: Error) => void
): Promise<void> {
  try {
    // Check if album already exists
    const { data: existing } = await supabase
      .from("albums")
      .select("slug")
      .eq("apple_music_id", album.appleId)
      .maybeSingle();

    if (existing) {
      navigate(`/album/${existing.slug}`);
      return;
    }

    // Generate slug
    const { data: slug } = await supabase.rpc('generate_album_slug', {
      artist_name: album.artistName,
      album_title: album.albumTitle
    });

    // Insert new album
    const { data, error } = await supabase
      .from("albums")
      .insert({
        apple_music_id: album.appleId,
        artist_name: album.artistName,
        album_title: album.albumTitle,
        year: album.year,
        artwork_url: album.artworkUrl,
        slug: slug || '',
      })
      .select()
      .single();

    if (error) throw error;

    if (data) {
      navigate(`/album/${data.slug}`);
    }
  } catch (error) {
    console.error("Error creating or navigating to album:", error);
    if (onError) {
      onError(error instanceof Error ? error : new Error("Failed to save album"));
    }
  }
}

/**
 * Ensures an album exists in the database and returns its UUID.
 * Creates the album if it doesn't exist.
 * 
 * @param albumData - Album data including apple music id and metadata
 * @returns Promise resolving to the database UUID of the album
 */
export async function ensureAlbumExists(
  albumData: { appleId: string; artistName: string; albumTitle: string; year?: number; artworkUrl?: string }
): Promise<string | null> {
  try {
    // Check if album already exists
    const { data: existing } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", albumData.appleId)
      .maybeSingle();

    if (existing) {
      return existing.id;
    }

    // Generate slug
    const { data: slug } = await supabase.rpc('generate_album_slug', {
      artist_name: albumData.artistName,
      album_title: albumData.albumTitle
    });

    // Insert new album
    const { data, error } = await supabase
      .from("albums")
      .insert({
        apple_music_id: albumData.appleId,
        artist_name: albumData.artistName,
        album_title: albumData.albumTitle,
        year: albumData.year,
        artwork_url: albumData.artworkUrl,
        slug: slug || '',
      })
      .select("id")
      .single();

    if (error) throw error;
    return data?.id || null;
  } catch (error) {
    console.error("Error ensuring album exists:", error);
    return null;
  }
}

