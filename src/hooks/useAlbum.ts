import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getAlbumDetails } from "@/lib/apple-music";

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
  tracks: {
    id: string;
    name: string;
    durationMs: number;
    trackNumber: number;
    previewUrl: string | null;
  }[];
}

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
  profiles: {
    username: string;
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

interface QuickRating {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
}

/**
 * Custom hook for managing album data and state.
 * 
 * Handles:
 * - Loading album details from database
 * - Fetching reviews and lists containing the album
 * - Loading album details from Apple Music API (editorial notes, tracks)
 * - Managing user's relationship to album (favorite, current, review)
 * 
 * @param albumSlug - URL slug of the album to load
 * @param reloadToken - Increment to force a reload even if the slug is unchanged
 * @returns Album data, reviews, lists, loading states, and user's relationship to album
 */
export function useAlbum(albumSlug: string | undefined, reloadToken: number = 0) {
  const loadedSlugRef = useRef<string | undefined>(undefined);
  const previousAlbumRef = useRef<Album | null>(null);

  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [userLists, setUserLists] = useState<{ id: string; title: string; containsAlbum: boolean }[]>([]);
  const [albumDetails, setAlbumDetails] = useState<AlbumDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [currentUsers, setCurrentUsers] = useState<StatusUser[]>([]);
  const [favoriteUsers, setFavoriteUsers] = useState<StatusUser[]>([]);
  const [quickRatings, setQuickRatings] = useState<QuickRating[]>([]);
  const [userQuickRating, setUserQuickRating] = useState<QuickRating | null>(null);
  const [userProfile, setUserProfile] = useState<{ username: string; avatar_url: string | null } | null>(null);

  // True immediately on navigation so the UI never shows stale album content.
  const isNavigating = albumSlug !== loadedSlugRef.current;

  // Load album when slug changes
  useEffect(() => {
    if (!albumSlug) return;

    let cancelled = false;
    const slug = albumSlug;

    // Store previous album before resetting
    if (album) {
      previousAlbumRef.current = album;
    }

    // Reset all state when navigating to a new album
    setAlbum(null);
    setLoading(true);

    // Reset dependent state when navigating to a new album
    setIsFavorite(false);
    setIsCurrent(false);
    setReviews([]);
    setUserReview(null);
    setLists([]);
    setUserLists([]);
    setAlbumDetails(null);
    setCurrentUsers([]);
    setFavoriteUsers([]);
      setQuickRatings([]);
      setUserQuickRating(null);
      setUserProfile(null);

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
          previousAlbumRef.current = null; // Clear previous once new is loaded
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

  // Load reviews, lists, status users, quick ratings, and check auth when album loads
  useEffect(() => {
    if (!album?.id) return;

    const checkAuthAndStatuses = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !album?.id) return;

      setUserId(user.id);

      // Load or create user's profile (so username/avatar always available)
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const metaUsername = typeof meta.username === "string" ? meta.username : undefined;
      const baseUsername = (metaUsername || (user.email ? user.email.split("@")[0] : "")).trim();
      const fallbackUsername = baseUsername || `user-${user.id.slice(0, 6)}`;

      // Immediately show a reasonable fallback so the UI never renders a blank row.
      setUserProfile((prev) => prev ?? { username: fallbackUsername, avatar_url: null });

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("username, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Error loading profile:", profileError);
      }

      if (profileData) {
        setUserProfile(profileData);
      } else {
        const insertPayload = {
          id: user.id,
          username: fallbackUsername,
          first_name: typeof meta.first_name === "string" ? meta.first_name : null,
          last_name: typeof meta.last_name === "string" ? meta.last_name : null,
          avatar_url: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
        };

        const { data: inserted, error: insertError } = await supabase
          .from("profiles")
          .insert(insertPayload)
          .select("username, avatar_url");

        if (!insertError) {
          const insertedProfile = Array.isArray(inserted) ? inserted[0] : inserted;
          if (insertedProfile) setUserProfile(insertedProfile);
          else setUserProfile({ username: fallbackUsername, avatar_url: null });
        } else {
          // If insert failed (e.g., row already exists), retry fetch once.
          const { data: retryProfile } = await supabase
            .from("profiles")
            .select("username, avatar_url")
            .eq("id", user.id)
            .maybeSingle();

          setUserProfile(retryProfile || { username: fallbackUsername, avatar_url: null });
        }
      }

      // Check favorite status
      const { data: favoriteData } = await supabase
        .from("statuses")
        .select("*")
        .eq("user_id", user.id)
        .eq("album_id", album.id)
        .eq("type", "favorite")
        .maybeSingle();

      setIsFavorite(!!favoriteData);

      // Check current status
      const { data: currentData } = await supabase
        .from("statuses")
        .select("*")
        .eq("user_id", user.id)
        .eq("album_id", album.id)
        .eq("type", "current")
        .maybeSingle();

      setIsCurrent(!!currentData);

      // Load user's review
      const { data: reviewData } = await supabase
        .from("reviews")
        .select("*, profiles(username, avatar_url)")
        .eq("user_id", user.id)
        .eq("album_id", album.id)
        .maybeSingle();

      if (reviewData) {
        setUserReview(reviewData as Review);
      }

      // Load user's quick rating
      const { data: quickRatingData } = await supabase
        .from("quick_ratings")
        .select("*, profiles(username, avatar_url)")
        .eq("user_id", user.id)
        .eq("album_id", album.id)
        .maybeSingle();

      if (quickRatingData) {
        setUserQuickRating(quickRatingData as unknown as QuickRating);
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
        .select("lists(id, title, description, user_id, profiles(username))")
        .eq("album_id", album.id);

      if (listItemsData) {
        const listsWithDetails = await Promise.all(
          listItemsData
            .map((item: any) => item.lists)
            .filter(Boolean)
            .map(async (list: any) => {
              const { data: firstItem } = await supabase
                .from("list_items")
                .select("albums(artwork_url)")
                .eq("list_id", list.id)
                .order("position", { ascending: true })
                .limit(1)
                .maybeSingle();

              const { count } = await supabase
                .from("list_items")
                .select("*", { count: "exact", head: true })
                .eq("list_id", list.id);

              return {
                ...list,
                artwork_url: firstItem?.albums?.artwork_url || null,
                album_count: count || 0,
              };
            })
        );
        setLists(listsWithDetails);
      }
    };

    const loadStatusUsers = async () => {
      if (!album?.id) return;

      // Load users who have this album as current
      const { data: currentStatuses } = await supabase
        .from("statuses")
        .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
        .eq("album_id", album.id)
        .eq("type", "current")
        .order("created_at", { ascending: false });

      if (currentStatuses) {
        const users = currentStatuses
          .map((s: any) => s.profiles)
          .filter(Boolean)
          .map((p: any) => ({
            id: p.id,
            username: p.username,
            first_name: p.first_name,
            last_name: p.last_name,
            avatar_url: p.avatar_url,
          }));
        setCurrentUsers(users);
      }

      // Load users who have this album as favorite
      const { data: favoriteStatuses } = await supabase
        .from("statuses")
        .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
        .eq("album_id", album.id)
        .eq("type", "favorite")
        .order("created_at", { ascending: false });

      if (favoriteStatuses) {
        const users = favoriteStatuses
          .map((s: any) => s.profiles)
          .filter(Boolean)
          .map((p: any) => ({
            id: p.id,
            username: p.username,
            first_name: p.first_name,
            last_name: p.last_name,
            avatar_url: p.avatar_url,
          }));
        setFavoriteUsers(users);
      }
    };

    const loadQuickRatings = async () => {
      if (!album?.id) return;

      const { data: ratingsData } = await supabase
        .from("quick_ratings")
        .select("*, profiles(username, avatar_url)")
        .eq("album_id", album.id)
        .order("created_at", { ascending: false });

      if (ratingsData) {
        setQuickRatings(ratingsData as unknown as QuickRating[]);
      }
    };

    checkAuthAndStatuses();
    loadReviews();
    loadLists();
    loadStatusUsers();
    loadQuickRatings();
  }, [album?.id]);

  // Load album details when apple_music_id is available
  useEffect(() => {
    if (!album?.apple_music_id) return;

    const loadAlbumDetails = async (appleId: string) => {
      setLoadingDetails(true);
      try {
        const details = await getAlbumDetails(appleId);
        if (details) {
          setAlbumDetails({
            editorialNotes: details.editorialNotes,
            tracks: details.tracks,
          });
        }
      } catch (error) {
        console.error("Error loading album details:", error);
      } finally {
        setLoadingDetails(false);
      }
    };

    loadAlbumDetails(album.apple_music_id);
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

      if (data) {
        // Check which lists already contain this album
        const listsWithStatus = await Promise.all(
          data.map(async (list) => {
            const { data: listItems } = await supabase
              .from("list_items")
              .select("id")
              .eq("list_id", list.id)
              .eq("album_id", album.id)
              .maybeSingle();

            return {
              ...list,
              containsAlbum: !!listItems,
            };
          })
        );
        setUserLists(listsWithStatus);
      }
    };

    loadUserLists();
  }, [userId, album?.id]);

  // Reload reviews function (for use in actions)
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

  // Reload lists function (for use in actions)
  const reloadLists = async () => {
    if (!album?.id) return;

    const { data: listItemsData } = await supabase
      .from("list_items")
      .select("lists(id, title, description, user_id, profiles(username))")
      .eq("album_id", album.id);

    if (listItemsData) {
      const listsWithDetails = await Promise.all(
        listItemsData
          .map((item: any) => item.lists)
          .filter(Boolean)
          .map(async (list: any) => {
            const { data: firstItem } = await supabase
              .from("list_items")
              .select("albums(artwork_url)")
              .eq("list_id", list.id)
              .order("position", { ascending: true })
              .limit(1)
              .maybeSingle();

            const { count } = await supabase
              .from("list_items")
              .select("*", { count: "exact", head: true })
              .eq("list_id", list.id);

            return {
              ...list,
              artwork_url: firstItem?.albums?.artwork_url || null,
              album_count: count || 0,
            };
          })
      );
      setLists(listsWithDetails);
    }
  };

  // Reload user lists function (for use in actions)
  const reloadUserLists = async () => {
    if (!userId || !album?.id) return;

    const { data } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
      // Check which lists already contain this album
      const listsWithStatus = await Promise.all(
        data.map(async (list) => {
          const { data: listItems } = await supabase
            .from("list_items")
            .select("id")
            .eq("list_id", list.id)
            .eq("album_id", album.id)
            .maybeSingle();

          return {
            ...list,
            containsAlbum: !!listItems,
          };
        })
      );
      setUserLists(listsWithStatus);
    }
  };

  // Reload status users function (for use in actions)
  const reloadStatusUsers = async () => {
    if (!album?.id) return;

    // Load users who have this album as current
    const { data: currentStatuses } = await supabase
      .from("statuses")
      .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
      .eq("album_id", album.id)
      .eq("type", "current")
      .order("created_at", { ascending: false });

    if (currentStatuses) {
      const users = currentStatuses
        .map((s: any) => s.profiles)
        .filter(Boolean)
        .map((p: any) => ({
          id: p.id,
          username: p.username,
          first_name: p.first_name,
          last_name: p.last_name,
          avatar_url: p.avatar_url,
        }));
      setCurrentUsers(users);
    }

    // Load users who have this album as favorite
    const { data: favoriteStatuses } = await supabase
      .from("statuses")
      .select("user_id, profiles(id, username, first_name, last_name, avatar_url)")
      .eq("album_id", album.id)
      .eq("type", "favorite")
      .order("created_at", { ascending: false });

    if (favoriteStatuses) {
      const users = favoriteStatuses
        .map((s: any) => s.profiles)
        .filter(Boolean)
        .map((p: any) => ({
          id: p.id,
          username: p.username,
          first_name: p.first_name,
          last_name: p.last_name,
          avatar_url: p.avatar_url,
        }));
      setFavoriteUsers(users);
    }
  };

  // Reload quick ratings function (for use in actions)
  const reloadQuickRatings = async () => {
    if (!album?.id) return;

    const { data: ratingsData } = await supabase
      .from("quick_ratings")
      .select("*, profiles(username, avatar_url)")
      .eq("album_id", album.id)
      .order("created_at", { ascending: false });

    if (ratingsData) {
      setQuickRatings(ratingsData as unknown as QuickRating[]);
    }

    // Also reload user's quick rating if logged in
    if (userId) {
      const { data: quickRatingData } = await supabase
        .from("quick_ratings")
        .select("*, profiles(username, avatar_url)")
        .eq("user_id", userId)
        .eq("album_id", album.id)
        .maybeSingle();

      setUserQuickRating(quickRatingData ? (quickRatingData as unknown as QuickRating) : null);
    }
  };

  // During navigation, return previous album so UI doesn't flash empty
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
    quickRatings,
    userQuickRating,
    userProfile,
    setIsFavorite,
    setIsCurrent,
    setUserReview,
    setUserLists,
    setUserQuickRating,
    reloadReviews,
    reloadLists,
    reloadUserLists,
    reloadStatusUsers,
    reloadQuickRatings,
  };
}

