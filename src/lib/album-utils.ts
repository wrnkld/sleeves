import { supabase } from "@/integrations/supabase/client";
import { AlbumSearchResult } from "./apple-music/types";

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
  // Start prefetching album details immediately (tracks/editorial) in background.
  // This warms the cache so the album page doesn't have to wait for a cold edge function.
  const detailsPromise = (async () => {
    try {
      const { getAlbumDetails } = await import("@/lib/apple-music");
      const { setCachedAlbumDetails } = await import("@/lib/album-details-cache");
      const details = await getAlbumDetails(album.appleId);
      if (details) {
        setCachedAlbumDetails(
          album.appleId,
          { editorialNotes: details.editorialNotes, tracks: details.tracks },
          7 * 24 * 60 * 60 * 1000
        );
      }
    } catch {
      // Non-fatal: cache prefetch is best-effort
    }
  })();

  try {
    // Check if album already exists
    const { data: existing } = await supabase
      .from("albums")
      .select("slug")
      .eq("apple_music_id", album.appleId)
      .maybeSingle();

    if (existing) {
      navigate(`/album/${existing.slug}`);
      // Wait for prefetch to finish in background (don't block navigation)
      detailsPromise.catch(() => {});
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
 * Ensures an album exists in the database by Apple Music ID.
 * Used to make Cmd/Ctrl+Click new-tab navigation reliable even when the album
 * hasn't been saved yet or the final slug differs due to collisions.
 */
export async function ensureAlbumExistsByAppleId(appleId: string): Promise<string> {
  // Check if it already exists
  const { data: existing } = await supabase
    .from("albums")
    .select("slug")
    .eq("apple_music_id", appleId)
    .maybeSingle();

  if (existing?.slug) return existing.slug;

  // Fetch details from Apple Music so we can create it
  const { getAlbumDetails } = await import("@/lib/apple-music");
  const details = await getAlbumDetails(appleId);
  if (!details) throw new Error("Could not fetch album details");

  // Seed the client cache so the album page can render tracks immediately.
  // This avoids a second slow Apple Music fetch right after navigation.
  try {
    const { setCachedAlbumDetails } = await import("@/lib/album-details-cache");
    setCachedAlbumDetails(
      appleId,
      {
        editorialNotes: details.editorialNotes,
        tracks: details.tracks,
      },
      7 * 24 * 60 * 60 * 1000,
    );
  } catch {
    // Non-fatal: cache is best-effort.
  }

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

  // If we raced another tab inserting, fetch the slug again.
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

/**
 * Resolves an album by its URL slug when it doesn't exist in the database.
 * 
 * Converts the slug back to a search query, searches Apple Music, and if a
 * matching album is found (by comparing generated slugs), creates it in the DB.
 * 
 * Returns the canonical slug if resolved, or null if no match found.
 */
export async function resolveAlbumBySlug(slug: string): Promise<string | null> {
  // Convert slug to a search term: "the-kinks-misfits-2024-remaster" → "the kinks misfits 2024 remaster"
  const searchTerm = slug.replace(/-/g, " ");

  try {
    const { searchAlbums } = await import("@/lib/apple-music");
    const results = await searchAlbums(searchTerm);

    if (!results || results.length === 0) return null;

    // Try to find a result whose generated slug matches the URL slug
    const match = results.find((r) => {
      const candidateSlug = generateClientAlbumSlug(r.artistName, r.albumTitle);
      return candidateSlug === slug;
    });

    if (!match) return null;

    // Found a match — create it in the DB via ensureAlbumExistsByAppleId
    return await ensureAlbumExistsByAppleId(match.appleId);
  } catch (error) {
    console.error("Error resolving album by slug:", error);
    return null;
  }
}


