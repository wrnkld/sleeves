import { supabase } from "@/integrations/supabase/client";
import { AlbumSearchResult } from "./apple-music";

/**
 * Generate a client-side slug for an album (for href purposes).
 * This matches the format used by the database generate_album_slug function.
 */
export function generateClientAlbumSlug(artistName: string, albumTitle: string): string {
  const combined = `${artistName} ${albumTitle}`;
  return combined
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 100);
}

/**
 * Generate a client-side slug for an artist (for href purposes).
 */
export function generateClientArtistSlug(artistName: string): string {
  return artistName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 100);
}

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

