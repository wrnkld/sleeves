import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getAlbumDetails } from "@/lib/apple-music";
import { fetchListDetails } from "@/lib/list-utils";
import {
  getCachedAlbumDetails,
  setCachedAlbumDetails,
  type CachedAlbumDetails,
} from "@/lib/album-details-cache";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id: string;
}

interface AlbumDetails {
  editorialNotes?: string;
  recordLabel?: string | null;
  appleMusicUrl?: string | null;
  contentRating?: string | null;
  tracks: {
    id: string;
    name: string;
    durationMs: number;
    trackNumber: number;
    previewUrl: string | null;
  }[];
}

const ALBUM_DETAILS_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
}

interface List {
  id: string;
  title: string;
  description: string | null;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
  artwork_url?: string | null;
  album_count?: number;
}

interface StatusUser {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

/** Shape returned by Supabase joins – avoids `as any` on every .map(). */
interface StatusWithProfile {
  user_id: string;
  profiles: StatusUser | null;
}

interface ListItemWithList {
  lists: {
    id: string;
    title: string;
    description: string | null;
    user_id: string;
    profiles: { username: string; avatar_url: string | null };
  } | null;
}

interface StatusWithAlbum {
  albums: {
    id: string;
    album_title: string;
    artist_name: string;
    year?: number;
    artwork_url?: string;
    slug: string;
  } | null;
}

/**
 * Custom hook for managing album data and state.
 */
export function useAlbum(albumSlug: string | undefined, reloadToken: number = 0) {
  const { userId } = useAuth();
  const loadedSlugRef = useRef<string | undefined>(undefined);
  const previousAlbumRef = useRef<Album | null>(null);

  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [userLists, setUserLists] = useState<{ id: string; title: string; containsAlbum: boolean }[]>([]);
  const [albumDetails, setAlbumDetails] = useState<AlbumDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [currentUsers, setCurrentUsers] = useState<StatusUser[]>([]);
  const [favoriteUsers, setFavoriteUsers] = useState<StatusUser[]>([]);

  const isNavigating = albumSlug !== loadedSlugRef.current;

  // Load album when slug changes
  useEffect(() => {
    if (!albumSlug) return;

    let cancelled = false;
    const slug = albumSlug;

    if (album) {
      previousAlbumRef.current = album;
    }

    setAlbum(null);
    setLoading(true);
    setIsFavorite(false);
    setIsCurrent(false);
    setReviews([]);
    setUserReview(null);
    setLists([]);
    setUserLists([]);
    setAlbumDetails(null);
    setCurrentUsers([]);
    setFavoriteUsers([]);

    const loadAlbum = async () => {
      try {
        const { data, error } = await supabase
          .from("albums")
          .select("*")
          .eq("slug", slug)
          .maybeSingle();

        if (error) throw error;
        if (!cancelled) {
          setAlbum(data);
          previousAlbumRef.current = null;
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Error loading album:", error);
          setAlbum(null);
          previousAlbumRef.current = null;
        }
      } finally {
        if (!cancelled) {
          loadedSlugRef.current = slug;
          setLoading(false);
        }
      }
    };

    loadAlbum();

    return () => {
      cancelled = true;
    };
  }, [albumSlug, reloadToken]);

  // Load reviews, lists, status users, and check auth when album loads
  useEffect(() => {
    if (!album?.id) return;

    const checkAuthAndStatuses = async () => {
      if (!userId || !album?.id) return;

      // Check favorite status
      const { data: favoriteData } = await supabase
        .from("statuses")
        .select("*")
        .eq("user_id", userId)
        .eq("album_id", album.id)
        .eq("type", "favorite")
        .maybeSingle();

      setIsFavorite(!!favoriteData);

      // Check current status
      const { data: currentData } = await supabase
        .from("statuses")
        .select("*")
        .eq("user_id", userId)
        .eq("album_id", album.id)
        .eq("type", "current")
        .maybeSingle();

      setIsCurrent(!!currentData);

      // Load user's review
      const { data: reviewData } = await supabase
        .from("reviews")
        .select("*, profiles(username, avatar_url)")
        .eq("user_id", userId)
        .eq("album_id", album.id)
        .maybeSingle();

      if (reviewData) {
        setUserReview(reviewData as Review);
      }
    };

    const loadReviews = async () => {
      if (!album?.id) return;

      const { data: reviewsData } = await supabase
        .from("reviews")
        .select("*, profiles(username, avatar_url)")
        .eq("album_id", album.id)
        .order("created_at", { ascending: false });

      if (reviewsData) {
        setReviews(reviewsData as Review[]);
      }
    };

    const loadLists = async () => {
      if (!album?.id) return;

      const { data: listItemsData } = await supabase
        .from("list_items")
        .select("lists(id, title, description, user_id, profiles(username, avatar_url))")
        .eq("album_id", album.id);

      if (listItemsData) {
        const rawLists = (listItemsData as unknown as ListItemWithList[])
          .map((item) => item.lists)
          .filter((l): l is NonNullable<ListItemWithList["lists"]> => l != null);

        const listIds = rawLists.map((l) => l.id);
        const detailsMap = await fetchListDetails(listIds);

        const listsWithDetails = rawLists.map((list) => {
          const details = detailsMap.get(list.id);
          return {
            ...list,
            artwork_url: details?.artwork_url || null,
            album_count: details?.album_count || 0,
          };
        });
        setLists(listsWithDetails);
      }
    };

    const loadStatusUsers = async () => {
      if (!album?.id) return;

      const { data: currentStatuses } = await supabase
        .from("statuses")
        .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
        .eq("album_id", album.id)
        .eq("type", "current")
        .order("created_at", { ascending: false });

      if (currentStatuses) {
        const users = (currentStatuses as unknown as StatusWithProfile[])
          .map((s) => s.profiles)
          .filter((p): p is StatusUser => p != null);
        setCurrentUsers(users);
      }

      const { data: favoriteStatuses } = await supabase
        .from("statuses")
        .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
        .eq("album_id", album.id)
        .eq("type", "favorite")
        .order("created_at", { ascending: false });

      if (favoriteStatuses) {
        const users = (favoriteStatuses as unknown as StatusWithProfile[])
          .map((s) => s.profiles)
          .filter((p): p is StatusUser => p != null);
        setFavoriteUsers(users);
      }
    };

    checkAuthAndStatuses();
    loadReviews();
    loadLists();
    loadStatusUsers();
  }, [album?.id, userId]);

  // Load album details when apple_music_id is available
  useEffect(() => {
    if (!album?.apple_music_id) return;

    const appleId = album.apple_music_id;

    // Instant load for repeat visits.
    const cached = getCachedAlbumDetails(appleId);
    if (cached) {
      setAlbumDetails(cached as AlbumDetails);
      setLoadingDetails(false);
      return;
    }

    let cancelled = false;

    const loadAlbumDetails = async (appleId: string) => {
      setLoadingDetails(true);
      try {
        const details = await getAlbumDetails(appleId);
        if (details) {
          const next: CachedAlbumDetails = {
            editorialNotes: details.editorialNotes,
            recordLabel: details.recordLabel,
            appleMusicUrl: details.appleMusicUrl,
            contentRating: details.contentRating,
            tracks: details.tracks,
          };
          if (!cancelled) {
            setAlbumDetails(next as AlbumDetails);
            setCachedAlbumDetails(appleId, next, ALBUM_DETAILS_CACHE_TTL_MS);
          }
        }
      } catch (error) {
        console.error("Error loading album details:", error);
      } finally {
        if (!cancelled) setLoadingDetails(false);
      }
    };

    loadAlbumDetails(appleId);

    return () => {
      cancelled = true;
    };
  }, [album?.apple_music_id]);

  // Load user lists when userId and album are available
  useEffect(() => {
    if (!userId || !album?.id) return;

    const loadUserLists = async () => {
      const { data } = await supabase
        .from("lists")
        .select("id, title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        const listIds = data.map((l) => l.id);

        // Batch check: which of the user's lists contain this album?
        const { data: containingItems } = await supabase
          .from("list_items")
          .select("list_id")
          .in("list_id", listIds)
          .eq("album_id", album.id);

        const containingSet = new Set(containingItems?.map((i) => i.list_id) || []);

        setUserLists(
          data.map((list) => ({
            ...list,
            containsAlbum: containingSet.has(list.id),
          }))
        );
      } else {
        setUserLists([]);
      }
    };

    loadUserLists();
  }, [userId, album?.id]);

  const reloadReviews = async () => {
    if (!album?.id) return;

    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*, profiles(username, avatar_url)")
      .eq("album_id", album.id)
      .order("created_at", { ascending: false });

    if (reviewsData) {
      setReviews(reviewsData as Review[]);
    }
  };

  const reloadLists = async () => {
    if (!album?.id) return;

    const { data: listItemsData } = await supabase
      .from("list_items")
      .select("lists(id, title, description, user_id, profiles(username, avatar_url))")
      .eq("album_id", album.id);

    if (listItemsData) {
      const rawLists = (listItemsData as unknown as ListItemWithList[])
        .map((item) => item.lists)
        .filter((l): l is NonNullable<ListItemWithList["lists"]> => l != null);

      const listIds = rawLists.map((l) => l.id);
      const detailsMap = await fetchListDetails(listIds);

      const listsWithDetails = rawLists.map((list) => {
        const details = detailsMap.get(list.id);
        return {
          ...list,
          artwork_url: details?.artwork_url || null,
          album_count: details?.album_count || 0,
        };
      });
      setLists(listsWithDetails);
    }
  };

  const reloadUserLists = async () => {
    if (!userId || !album?.id) return;

    const { data } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      const listIds = data.map((l) => l.id);

      const { data: containingItems } = await supabase
        .from("list_items")
        .select("list_id")
        .in("list_id", listIds)
        .eq("album_id", album.id);

      const containingSet = new Set(containingItems?.map((i) => i.list_id) || []);

      setUserLists(
        data.map((list) => ({
          ...list,
          containsAlbum: containingSet.has(list.id),
        }))
      );
    } else {
      setUserLists([]);
    }
  };

  const reloadStatusUsers = async () => {
    if (!album?.id) return;

    const { data: currentStatuses } = await supabase
      .from("statuses")
      .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
      .eq("album_id", album.id)
      .eq("type", "current")
      .order("created_at", { ascending: false });

    if (currentStatuses) {
      const users = (currentStatuses as unknown as StatusWithProfile[])
        .map((s) => s.profiles)
        .filter((p): p is StatusUser => p != null);
      setCurrentUsers(users);
    }

    const { data: favoriteStatuses } = await supabase
      .from("statuses")
      .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
      .eq("album_id", album.id)
      .eq("type", "favorite")
      .order("created_at", { ascending: false });

    if (favoriteStatuses) {
      const users = (favoriteStatuses as unknown as StatusWithProfile[])
        .map((s) => s.profiles)
        .filter((p): p is StatusUser => p != null);
      setFavoriteUsers(users);
    }
  };

  const displayAlbum = album ?? previousAlbumRef.current;

  return {
    album: displayAlbum,
    loading,
    isNavigating,
    isFavorite,
    isCurrent,
    userId,
    reviews,
    userReview,
    lists,
    userLists,
    albumDetails,
    loadingDetails,
    currentUsers,
    favoriteUsers,
    setIsFavorite,
    setIsCurrent,
    setUserReview,
    setUserLists,
    reloadReviews,
    reloadLists,
    reloadUserLists,
    reloadStatusUsers,
  };
}
