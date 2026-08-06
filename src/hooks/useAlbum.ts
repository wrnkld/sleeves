import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getAlbumDetails } from "@/lib/apple-music";
import { fetchListDetails } from "@/lib/list-utils";
import { currentsCutoffISO } from "@/lib/status-utils";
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
  artworkUrl?: string;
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
  slug: string;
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
    slug: string;
    description: string | null;
    user_id: string;
    profiles: { username: string; avatar_url: string | null };
  } | null;
}

// ── Shared data-fetching helpers (used by both initial load & reload) ──

async function fetchReviews(albumId: string): Promise<Review[]> {
  const { data } = await supabase
    .from("reviews")
    .select("*, profiles(username, avatar_url)")
    .eq("album_id", albumId)
    .order("created_at", { ascending: false });
  return (data as Review[]) ?? [];
}

async function fetchAlbumLists(albumId: string): Promise<List[]> {
  const { data: listItemsData } = await supabase
    .from("list_items")
    .select("lists(id, title, slug, description, user_id, profiles(username, avatar_url))")
    .eq("album_id", albumId);

  if (!listItemsData) return [];

  const rawLists = (listItemsData as unknown as ListItemWithList[])
    .map((item) => item.lists)
    .filter((l): l is NonNullable<ListItemWithList["lists"]> => l != null);

  const listIds = rawLists.map((l) => l.id);
  const detailsMap = await fetchListDetails(listIds);

  return rawLists.map((list) => {
    const details = detailsMap.get(list.id);
    return {
      ...list,
      artwork_url: details?.artwork_url || null,
      album_count: details?.album_count || 0,
    };
  });
}

async function fetchStatusUsers(albumId: string, type: "current" | "favorite"): Promise<StatusUser[]> {
  // Note: no expiry filter here — the album page Activity list is a permanent
  // log, so older "current" entries stay visible even after they expire
  // from feeds/profiles.
  const { data } = await supabase
    .from("statuses")
    .select("user_id, created_at, profiles(id, username, first_name, last_name, avatar_url)")
    .eq("album_id", albumId)
    .eq("type", type)
    .order("created_at", { ascending: false });


  if (!data) return [];
  return (data as unknown as StatusWithProfile[])
    .map((s) => s.profiles)
    .filter((p): p is StatusUser => p != null);
}

async function fetchUserListsWithAlbum(
  userId: string,
  albumId: string
): Promise<{ id: string; title: string; containsAlbum: boolean }[]> {
  const { data } = await supabase
    .from("lists")
    .select("id, title")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (!data || data.length === 0) return [];

  const listIds = data.map((l) => l.id);
  const { data: containingItems } = await supabase
    .from("list_items")
    .select("list_id")
    .in("list_id", listIds)
    .eq("album_id", albumId);

  const containingSet = new Set(containingItems?.map((i) => i.list_id) || []);
  return data.map((list) => ({ ...list, containsAlbum: containingSet.has(list.id) }));
}

// ── Hook ──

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
    return () => { cancelled = true; };
  }, [albumSlug, reloadToken]);

  // Load reviews, lists, status users, and check auth when album loads
  useEffect(() => {
    if (!album?.id) return;
    const albumId = album.id;

    const checkAuthAndStatuses = async () => {
      if (!userId) return;

      const [{ data: favoriteData }, { data: currentData }, { data: reviewData }] =
        await Promise.all([
          supabase.from("statuses").select("*").eq("user_id", userId).eq("album_id", albumId).eq("type", "favorite").maybeSingle(),
          supabase.from("statuses").select("*").eq("user_id", userId).eq("album_id", albumId).eq("type", "current").gte("created_at", currentsCutoffISO()).maybeSingle(),
          supabase.from("reviews").select("*, profiles(username, avatar_url)").eq("user_id", userId).eq("album_id", albumId).maybeSingle(),
        ]);

      setIsFavorite(!!favoriteData);
      setIsCurrent(!!currentData);
      if (reviewData) setUserReview(reviewData as Review);
    };

    // Fire all data loads in parallel
    checkAuthAndStatuses();
    fetchReviews(albumId).then(setReviews);
    fetchAlbumLists(albumId).then(setLists);
    fetchStatusUsers(albumId, "current").then(setCurrentUsers);
    fetchStatusUsers(albumId, "favorite").then(setFavoriteUsers);
  }, [album?.id, userId]);

  // Load album details when apple_music_id is available
  useEffect(() => {
    if (!album?.apple_music_id) return;
    const appleId = album.apple_music_id;

    const cached = getCachedAlbumDetails(appleId);
    if (cached) {
      setAlbumDetails(cached as AlbumDetails);
      setLoadingDetails(false);
      return;
    }

    let cancelled = false;
    setLoadingDetails(true);

    getAlbumDetails(appleId)
      .then((details) => {
        if (!details || cancelled) return;
        const next: CachedAlbumDetails = {
          artworkUrl: details.artworkUrl,
          editorialNotes: details.editorialNotes,
          recordLabel: details.recordLabel,
          appleMusicUrl: details.appleMusicUrl,
          contentRating: details.contentRating,
          tracks: details.tracks,
        };
        setAlbumDetails(next as AlbumDetails);
        setCachedAlbumDetails(appleId, next, ALBUM_DETAILS_CACHE_TTL_MS);
      })
      .catch((error) => console.error("Error loading album details:", error))
      .finally(() => { if (!cancelled) setLoadingDetails(false); });

    return () => { cancelled = true; };
  }, [album?.apple_music_id]);

  // Load user lists when userId and album are available
  useEffect(() => {
    if (!userId || !album?.id) return;
    fetchUserListsWithAlbum(userId, album.id).then(setUserLists);
  }, [userId, album?.id]);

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
    reloadReviews: () => album?.id ? fetchReviews(album.id).then(setReviews) : Promise.resolve(),
    reloadLists: () => album?.id ? fetchAlbumLists(album.id).then(setLists) : Promise.resolve(),
    reloadUserLists: () => (userId && album?.id) ? fetchUserListsWithAlbum(userId, album.id).then(setUserLists) : Promise.resolve(),
    reloadStatusUsers: async () => {
      if (!album?.id) return;
      const [current, favorite] = await Promise.all([
        fetchStatusUsers(album.id, "current"),
        fetchStatusUsers(album.id, "favorite"),
      ]);
      setCurrentUsers(current);
      setFavoriteUsers(favorite);
    },
  };
}
