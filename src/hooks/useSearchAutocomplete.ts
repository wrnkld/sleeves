import { useState, useCallback, useRef, useEffect } from "react";
import { searchAlbums, AlbumSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";

interface AlbumStatus {
  isFavorite: boolean;
  isCurrent: boolean;
}

interface AlbumWithStatus extends AlbumSearchResult {
  dbId?: string;
  status: AlbumStatus;
}

/**
 * Hook for search autocomplete with status actions.
 * 
 * Handles:
 * - Debounced Apple Music API search
 * - Fetching favorite/current status for results
 * - Album upsert for status toggling
 * - Loading states
 */
export function useSearchAutocomplete(userId: string | null) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AlbumWithStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch statuses for a list of apple music IDs
  const fetchStatuses = useCallback(async (
    albums: AlbumSearchResult[]
  ): Promise<AlbumWithStatus[]> => {
    if (!userId || albums.length === 0) {
      return albums.map(a => ({ ...a, status: { isFavorite: false, isCurrent: false } }));
    }

    const appleIds = albums.map(a => a.appleId);
    
    // First, find which albums exist in our DB
    const { data: dbAlbums } = await supabase
      .from("albums")
      .select("id, apple_music_id")
      .in("apple_music_id", appleIds);

    const dbAlbumMap = new Map(
      (dbAlbums || []).map(a => [a.apple_music_id, a.id])
    );

    const dbIds = Array.from(dbAlbumMap.values());

    // Then fetch statuses for those albums
    const { data: statuses } = dbIds.length > 0
      ? await supabase
          .from("statuses")
          .select("album_id, type")
          .eq("user_id", userId)
          .in("album_id", dbIds)
      : { data: [] };

    // Build status map
    const statusMap = new Map<string, AlbumStatus>();
    for (const status of statuses || []) {
      const existing = statusMap.get(status.album_id) || { isFavorite: false, isCurrent: false };
      if (status.type === "favorite") existing.isFavorite = true;
      if (status.type === "current") existing.isCurrent = true;
      statusMap.set(status.album_id, existing);
    }

    return albums.map(album => {
      const dbId = dbAlbumMap.get(album.appleId);
      const status = dbId ? statusMap.get(dbId) || { isFavorite: false, isCurrent: false } : { isFavorite: false, isCurrent: false };
      return { ...album, dbId, status };
    });
  }, [userId]);

  // Perform search with debounce
  const search = useCallback(async (term: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (!term.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    setIsOpen(true);

    debounceRef.current = setTimeout(async () => {
      try {
        const albums = await searchAlbums(term);
        const albumsWithStatus = await fetchStatuses(albums.slice(0, 8)); // Limit results
        setResults(albumsWithStatus);
      } catch (error) {
        console.error("Search error:", error);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 300);
  }, [fetchStatuses]);

  // Ensure album exists in DB, return its ID
  const ensureAlbumExists = useCallback(async (album: AlbumSearchResult): Promise<string | null> => {
    // Check if exists
    const { data: existing } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", album.appleId)
      .maybeSingle();

    if (existing) return existing.id;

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
        year: album.year,
        artwork_url: album.artworkUrl,
        slug: slug || "",
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error creating album:", error);
      return null;
    }

    return newAlbum?.id || null;
  }, []);

  // Toggle favorite status
  const toggleFavorite = useCallback(async (album: AlbumWithStatus) => {
    if (!userId) return;

    const albumId = album.dbId || await ensureAlbumExists(album);
    if (!albumId) return;

    // Optimistic update
    setResults(prev => prev.map(a => 
      a.appleId === album.appleId 
        ? { ...a, dbId: albumId, status: { ...a.status, isFavorite: !a.status.isFavorite } }
        : a
    ));

    try {
      if (album.status.isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "favorite");
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: albumId,
          type: "favorite",
        });
        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: albumId,
        });
      }
    } catch (error) {
      // Revert on error
      setResults(prev => prev.map(a => 
        a.appleId === album.appleId 
          ? { ...a, status: { ...a.status, isFavorite: album.status.isFavorite } }
          : a
      ));
      console.error("Error toggling favorite:", error);
    }
  }, [userId, ensureAlbumExists]);

  // Toggle current status
  const toggleCurrent = useCallback(async (album: AlbumWithStatus) => {
    if (!userId) return;

    const albumId = album.dbId || await ensureAlbumExists(album);
    if (!albumId) return;

    // Optimistic update
    setResults(prev => prev.map(a => 
      a.appleId === album.appleId 
        ? { ...a, dbId: albumId, status: { ...a.status, isCurrent: !a.status.isCurrent } }
        : a
    ));

    try {
      if (album.status.isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "current");
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: albumId,
          type: "current",
        });
        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: albumId,
        });
      }
    } catch (error) {
      // Revert on error
      setResults(prev => prev.map(a => 
        a.appleId === album.appleId 
          ? { ...a, status: { ...a.status, isCurrent: album.status.isCurrent } }
          : a
      ));
      console.error("Error toggling current:", error);
    }
  }, [userId, ensureAlbumExists]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return {
    query,
    setQuery,
    results,
    isLoading,
    isOpen,
    setIsOpen,
    search,
    toggleFavorite,
    toggleCurrent,
    ensureAlbumExists,
  };
}

export type { AlbumWithStatus };
