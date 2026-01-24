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

export interface DbAlbum {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id: string;
  slug: string;
}

/**
 * Ensures an album exists in the database and returns the full album data.
 * Used for opening albums in the modal.
 */
export async function ensureAlbumExists(
  album: AlbumSearchResult | { appleId: string; artistName: string; albumTitle: string; year?: number; artworkUrl?: string }
): Promise<DbAlbum> {
  // Check if album already exists
  const { data: existing } = await supabase
    .from("albums")
    .select("*")
    .eq("apple_music_id", album.appleId)
    .maybeSingle();

  if (existing) {
    return existing as DbAlbum;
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

  if (error) {
    // Race condition - try fetching again
    const { data: raced } = await supabase
      .from("albums")
      .select("*")
      .eq("apple_music_id", album.appleId)
      .maybeSingle();
    
    if (raced) return raced as DbAlbum;
    throw error;
  }

  return data as DbAlbum;
}

/**
 * Ensures an album exists in the database by Apple Music ID.
 */
export async function ensureAlbumExistsByAppleId(appleId: string): Promise<string> {
  const { data: existing } = await supabase
    .from("albums")
    .select("slug")
    .eq("apple_music_id", appleId)
    .maybeSingle();

  if (existing?.slug) return existing.slug;

  const { getAlbumDetails } = await import("@/lib/apple-music");
  const details = await getAlbumDetails(appleId);
  if (!details) throw new Error("Could not fetch album details");

  const { data: slug } = await supabase.rpc("generate_album_slug", {
    artist_name: details.artistName,
    album_title: details.albumTitle,
  });

  const { data, error } = await supabase
    .from("albums")
    .insert({
      apple_music_id: details.appleId,
      artist_name: details.artistName,
      album_title: details.albumTitle,
      year: details.year,
      artwork_url: details.artworkUrl,
      slug: slug || "",
    })
    .select("slug")
    .single();

  if (error) {
    const { data: raced } = await supabase
      .from("albums")
      .select("slug")
      .eq("apple_music_id", appleId)
      .maybeSingle();

    if (raced?.slug) return raced.slug;
    throw error;
  }

  if (!data?.slug) throw new Error("Album created but missing slug");
  return data.slug;
}

// Legacy function for backwards compatibility
export async function createOrNavigateToAlbum(
  album: AlbumSearchResult | { appleId: string; artistName: string; albumTitle: string; year?: number; artworkUrl?: string },
  navigate: (path: string) => void,
  onError?: (error: Error) => void
): Promise<void> {
  try {
    const dbAlbum = await ensureAlbumExists(album);
    navigate(`/album/${dbAlbum.slug}`);
  } catch (error) {
    console.error("Error creating or navigating to album:", error);
    if (onError) {
      onError(error instanceof Error ? error : new Error("Failed to save album"));
    }
  }
}
