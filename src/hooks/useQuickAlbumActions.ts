import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ensureAlbumInDb } from "@/lib/album-db";
import type { AlbumSearchResult } from "@/lib/apple-music";

interface AlbumStatus {
  albumId: string;
  isFavorite: boolean;
  isCurrent: boolean;
}

/**
 * Hook to manage quick favorite/current actions for a list of albums.
 * Handles fetching statuses and toggling them with proper database operations.
 * 
 * @param albums - Array of AlbumSearchResult from Apple Music API
 */
export function useQuickAlbumActions(albums: AlbumSearchResult[]) {
  const [userId, setUserId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<AlbumStatus[]>([]);
  const [dbAlbumMap, setDbAlbumMap] = useState<Map<string, string>>(new Map()); // appleId -> dbId

  // Load user and existing statuses
  useEffect(() => {
    const loadUserAndStatuses = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setUserId(null);
        return;
      }
      setUserId(user.id);

      if (albums.length === 0) return;

      // Get all album apple_music_ids
      const appleIds = albums.map(a => a.appleId);

      // Find which albums exist in our database
      const { data: dbAlbums } = await supabase
        .from("albums")
        .select("id, apple_music_id")
        .in("apple_music_id", appleIds);

      const albumMap = new Map<string, string>();
      dbAlbums?.forEach(a => albumMap.set(a.apple_music_id, a.id));
      setDbAlbumMap(albumMap);

      // Get statuses for albums that exist in DB
      const dbIds = Array.from(albumMap.values());
      if (dbIds.length === 0) {
        setStatuses(albums.map(a => ({ albumId: a.appleId, isFavorite: false, isCurrent: false })));
        return;
      }

      const { data: statusData } = await supabase
        .from("statuses")
        .select("album_id, type")
        .eq("user_id", user.id)
        .in("album_id", dbIds);

      // Build status map
      const statusMap = new Map<string, { favorite: boolean; current: boolean }>();
      statusData?.forEach(s => {
        const existing = statusMap.get(s.album_id) || { favorite: false, current: false };
        if (s.type === "favorite") existing.favorite = true;
        if (s.type === "current") existing.current = true;
        statusMap.set(s.album_id, existing);
      });

      // Map back to apple IDs for the UI
      const newStatuses: AlbumStatus[] = albums.map(a => {
        const dbId = albumMap.get(a.appleId);
        const status = dbId ? statusMap.get(dbId) : null;
        return {
          albumId: a.appleId,
          isFavorite: status?.favorite ?? false,
          isCurrent: status?.current ?? false,
        };
      });

      setStatuses(newStatuses);
    };

    loadUserAndStatuses();
  }, [albums]);

  /**
   * Ensures album exists in database, returns the database ID.
   * Uses cache when available.
   */
  const ensureAlbumExists = useCallback(async (appleId: string): Promise<string | null> => {
    // Check cache first
    const cached = dbAlbumMap.get(appleId);
    if (cached) return cached;

    // Find album data
    const album = albums.find(a => a.appleId === appleId);
    if (!album) return null;

    const dbId = await ensureAlbumInDb({
      appleId: album.appleId,
      artistName: album.artistName,
      albumTitle: album.albumTitle,
      year: album.year,
      artworkUrl: album.artworkUrl,
    });

    if (dbId) {
      setDbAlbumMap(prev => new Map(prev).set(appleId, dbId));
    }

    return dbId;
  }, [albums, dbAlbumMap]);

  /**
   * Gets the database ID for an album, ensuring it exists first.
   * This is the public API for components that need to resolve Apple Music IDs.
   */
  const getDbAlbumId = useCallback(async (appleId: string): Promise<string | null> => {
    if (!userId) {
      toast.error("Please sign in");
      return null;
    }
    return ensureAlbumExists(appleId);
  }, [userId, ensureAlbumExists]);

  const toggleFavorite = useCallback(async (appleId: string): Promise<boolean> => {
    if (!userId) {
      toast.error("Please sign in to add favorites");
      return false;
    }

    try {
      const dbId = await ensureAlbumExists(appleId);
      if (!dbId) {
        toast.error("Could not save album");
        return false;
      }

      const status = statuses.find(s => s.albumId === appleId);
      const isFavorite = status?.isFavorite ?? false;

      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", dbId)
          .eq("type", "favorite");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: dbId, type: "favorite" });

        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: dbId, type: "favorite" });
      }

      setStatuses(prev =>
        prev.map(s =>
          s.albumId === appleId ? { ...s, isFavorite: !isFavorite } : s
        )
      );

      return true;
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Failed to update favorite");
      return false;
    }
  }, [userId, statuses, ensureAlbumExists]);

  const toggleCurrent = useCallback(async (appleId: string): Promise<boolean> => {
    if (!userId) {
      toast.error("Please sign in to add to currents");
      return false;
    }

    try {
      const dbId = await ensureAlbumExists(appleId);
      if (!dbId) {
        toast.error("Could not save album");
        return false;
      }

      const status = statuses.find(s => s.albumId === appleId);
      const isCurrent = status?.isCurrent ?? false;

      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", dbId)
          .eq("type", "current");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: dbId, type: "current" });

        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: dbId, type: "current" });
      }

      setStatuses(prev =>
        prev.map(s =>
          s.albumId === appleId ? { ...s, isCurrent: !isCurrent } : s
        )
      );

      return true;
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Failed to update current");
      return false;
    }
  }, [userId, statuses, ensureAlbumExists]);

  return {
    userId,
    statuses,
    toggleFavorite,
    toggleCurrent,
    getDbAlbumId,
    dbAlbumMap,
  };
}
