import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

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
  const [userId, setUserId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<AlbumStatus[]>([]);

  // Load user and existing statuses
  useEffect(() => {
    let cancelled = false;

    const loadUserAndStatuses = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (cancelled) return;
      
      if (!user) {
        setUserId(null);
        setStatuses(albums.map(a => ({ albumId: a.id, isFavorite: false, isCurrent: false })));
        return;
      }
      setUserId(user.id);

      if (albums.length === 0) {
        setStatuses([]);
        return;
      }

      // Get statuses for these albums
      const dbIds = albums.map(a => a.id);

      const { data: statusData } = await supabase
        .from("statuses")
        .select("album_id, type")
        .eq("user_id", user.id)
        .in("album_id", dbIds);

      if (cancelled) return;

      // Build status map
      const statusMap = new Map<string, { favorite: boolean; current: boolean }>();
      statusData?.forEach(s => {
        const existing = statusMap.get(s.album_id) || { favorite: false, current: false };
        if (s.type === "favorite") existing.favorite = true;
        if (s.type === "current") existing.current = true;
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

    loadUserAndStatuses();
    
    return () => { cancelled = true; };
  }, [albums]);

  const toggleFavorite = useCallback(async (albumId: string): Promise<boolean> => {
    if (!userId) return false;

    try {
      const status = statuses.find(s => s.albumId === albumId);
      const isFavorite = status?.isFavorite ?? false;

      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "favorite");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: albumId, type: "favorite" });

        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: albumId, type: "favorite" });
      }

      setStatuses(prev =>
        prev.map(s =>
          s.albumId === albumId ? { ...s, isFavorite: !isFavorite } : s
        )
      );

      return true;
    } catch (error) {
      console.error("Error toggling favorite:", error);
      return false;
    }
  }, [userId, statuses]);

  const toggleCurrent = useCallback(async (albumId: string): Promise<boolean> => {
    if (!userId) return false;

    try {
      const status = statuses.find(s => s.albumId === albumId);
      const isCurrent = status?.isCurrent ?? false;

      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "current");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: albumId, type: "current" });

        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: albumId, type: "current" });
      }

      setStatuses(prev =>
        prev.map(s =>
          s.albumId === albumId ? { ...s, isCurrent: !isCurrent } : s
        )
      );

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