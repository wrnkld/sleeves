import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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
   * Ensures album exists in database, returns the database ID
   */
  const ensureAlbumExists = async (appleId: string): Promise<string | null> => {
    // Check if we already have it
    let dbId = dbAlbumMap.get(appleId);
    if (dbId) return dbId;

    // Find album data
    const album = albums.find(a => a.appleId === appleId);
    if (!album) return null;

    // Generate slug and insert
    const { data: slug } = await supabase.rpc("generate_album_slug", {
      artist_name: album.artistName,
      album_title: album.albumTitle,
    });

    const { data: newAlbum, error } = await supabase
      .from("albums")
      .insert({
        apple_music_id: appleId,
        artist_name: album.artistName,
        album_title: album.albumTitle,
        year: album.year || null,
        artwork_url: album.artworkUrl || null,
        slug: slug || "",
      })
      .select()
      .single();

    if (error) {
      // Might already exist (race condition), try to fetch
      const { data: existing } = await supabase
        .from("albums")
        .select("id")
        .eq("apple_music_id", appleId)
        .maybeSingle();

      if (existing) {
        dbId = existing.id;
        setDbAlbumMap(prev => new Map(prev).set(appleId, dbId!));
        return dbId;
      }
      return null;
    }

    dbId = newAlbum.id;
    setDbAlbumMap(prev => new Map(prev).set(appleId, dbId!));
    return dbId;
  };

  /**
   * Gets the database ID for an album, ensuring it exists first
   */
  const getDbAlbumId = useCallback(async (appleId: string): Promise<string | null> => {
    if (!userId) {
      toast.error("Please sign in");
      return null;
    }
    return ensureAlbumExists(appleId);
  }, [userId, albums, dbAlbumMap]);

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
        // Remove favorite
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", dbId)
          .eq("type", "favorite");
      } else {
        // Add favorite
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: dbId, type: "favorite" });

        // Add activity
        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: dbId, type: "favorite" });
      }

      // Update local state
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
  }, [userId, statuses, albums]);

  const toggleCurrent = useCallback(async (appleId: string): Promise<boolean> => {
    if (!userId) {
      toast.error("Please sign in to add to current");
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
        // Remove current
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", dbId)
          .eq("type", "current");
      } else {
        // Add current
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: dbId, type: "current" });

        // Add activity
        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: dbId, type: "current" });
      }

      // Update local state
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
  }, [userId, statuses, albums]);

  return {
    userId,
    statuses,
    toggleFavorite,
    toggleCurrent,
    getDbAlbumId,
    dbAlbumMap,
  };
}
