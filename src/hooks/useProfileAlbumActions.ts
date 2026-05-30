import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toggleStatus, isCurrentExpired } from "@/lib/status-utils";

interface AlbumStatus {
  albumId: string;
  isFavorite: boolean;
  isCurrent: boolean;
}

interface DbAlbum {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug?: string;
  apple_music_id?: string;
}

/**
 * Hook to manage quick favorite/current actions for albums that already exist in DB.
 * Used for Profile page where albums are already in the database.
 */
export function useProfileAlbumActions(albums: DbAlbum[]) {
  const { userId } = useAuth();
  const [statuses, setStatuses] = useState<AlbumStatus[]>([]);

  // Load existing statuses
  useEffect(() => {
    let cancelled = false;

    const loadStatuses = async () => {
      if (!userId) {
        setStatuses(albums.map(a => ({ albumId: a.id, isFavorite: false, isCurrent: false })));
        return;
      }

      if (albums.length === 0) {
        setStatuses([]);
        return;
      }

      // Get statuses for these albums
      const dbIds = albums.map(a => a.id);

      const { data: statusData } = await supabase
        .from("statuses")
        .select("album_id, type, created_at")
        .eq("user_id", userId)
        .in("album_id", dbIds);

      if (cancelled) return;

      // Build status map
      const statusMap = new Map<string, { favorite: boolean; current: boolean }>();
      statusData?.forEach(s => {
        const existing = statusMap.get(s.album_id) || { favorite: false, current: false };
        if (s.type === "favorite") existing.favorite = true;
        if (s.type === "current" && !isCurrentExpired(s.created_at)) existing.current = true;
        statusMap.set(s.album_id, existing);
      });

      const newStatuses: AlbumStatus[] = albums.map(a => {
        const status = statusMap.get(a.id);
        return {
          albumId: a.id,
          isFavorite: status?.favorite ?? false,
          isCurrent: status?.current ?? false,
        };
      });

      setStatuses(newStatuses);
    };

    loadStatuses();
    
    return () => { cancelled = true; };
  }, [albums, userId]);

  const toggleFavorite = useCallback(async (albumId: string): Promise<boolean> => {
    if (!userId) return false;
    try {
      const was = statuses.find(s => s.albumId === albumId)?.isFavorite ?? false;
      await toggleStatus(userId, albumId, "favorite", was);
      setStatuses(prev => prev.map(s => s.albumId === albumId ? { ...s, isFavorite: !was } : s));
      return true;
    } catch (error) {
      console.error("Error toggling favorite:", error);
      return false;
    }
  }, [userId, statuses]);

  const toggleCurrent = useCallback(async (albumId: string): Promise<boolean> => {
    if (!userId) return false;
    try {
      const was = statuses.find(s => s.albumId === albumId)?.isCurrent ?? false;
      await toggleStatus(userId, albumId, "current", was);
      setStatuses(prev => prev.map(s => s.albumId === albumId ? { ...s, isCurrent: !was } : s));
      return true;
    } catch (error) {
      console.error("Error toggling current:", error);
      return false;
    }
  }, [userId, statuses]);

  return {
    userId,
    statuses,
    toggleFavorite,
    toggleCurrent,
  };
}