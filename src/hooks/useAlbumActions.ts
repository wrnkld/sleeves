import React, { useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { searchArtists } from "@/lib/apple-music";
import { reviewSchema, listTitleSchema, validateInput, isValidationError } from "@/lib/validation";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id: string;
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

/**
 * Custom hook for album-related user actions.
 * 
 * Provides functions for:
 * - Toggling favorite/current status
 * - Submitting/updating reviews
 * - Adding albums to lists
 * - Creating new lists
 * - Navigating to artist pages
 * - Deleting reviews
 * 
 * All actions include optimistic UI updates and error handling.
 * 
 * @param album - Album data
 * @param userId - Current user's ID
 * @param isFavorite - Whether album is currently favorited
 * @param isCurrent - Whether album is currently being listened to
 * @param setIsFavorite - State setter for favorite status
 * @param setIsCurrent - State setter for current status
 * @param setUserReview - State setter for user's review
 * @param reloadReviews - Function to reload reviews list
 * @param reloadLists - Function to reload lists containing this album
 * @param reloadUserLists - Function to reload user's own lists
 * @returns Object containing all action handlers and pending states
 */
export function useAlbumActions(
  album: Album | null,
  userId: string | null,
  isFavorite: boolean,
  isCurrent: boolean,
  setIsFavorite: (value: boolean) => void,
  setIsCurrent: (value: boolean) => void,
  setUserReview: (review: Review | null) => void,
  setUserLists: React.Dispatch<React.SetStateAction<{ id: string; title: string; containsAlbum: boolean }[]>>,
  reloadReviews: () => Promise<void>,
  reloadLists: () => Promise<void>,
  reloadUserLists: () => Promise<void>
) {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  
  // Pending states to prevent double-clicks
  const [isFavoritePending, setIsFavoritePending] = useState(false);
  const [isCurrentPending, setIsCurrentPending] = useState(false);

  const toggleFavorite = useCallback(async () => {
    if (!userId || !album?.id || isFavoritePending) return;

    setIsFavoritePending(true);
    const wasIsFavorite = isFavorite;
    
    try {
      if (wasIsFavorite) {
        // Optimistic update
        setIsFavorite(false);
        
        const { error } = await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "favorite");
        
        if (error) throw error;
        toast.success("Removed from favorites");
      } else {
        // Optimistic update
        setIsFavorite(true);
        
        const { error } = await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: album.id,
            type: "favorite",
          });

        if (error) throw error;

        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: album.id,
        });
        
        toast.success("Added to favorites");
      }
    } catch (error) {
      // Revert optimistic update on error
      setIsFavorite(wasIsFavorite);
      console.error("Error toggling favorite:", error);
      toast.error("Could not update");
    } finally {
      setIsFavoritePending(false);
    }
  }, [userId, album?.id, isFavorite, isFavoritePending, setIsFavorite]);

  const toggleCurrent = useCallback(async () => {
    if (!userId || !album?.id || isCurrentPending) return;

    setIsCurrentPending(true);
    const wasIsCurrent = isCurrent;
    
    try {
      if (wasIsCurrent) {
        // Optimistic update
        setIsCurrent(false);
        
        const { error } = await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "current");
        
        if (error) throw error;
        toast.success("Removed from current");
      } else {
        // Optimistic update
        setIsCurrent(true);
        
        const { error } = await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: album.id,
            type: "current",
          });

        if (error) throw error;

        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: album.id,
        });
        
        toast.success("Added to currents");
      }
    } catch (error) {
      // Revert optimistic update on error
      setIsCurrent(wasIsCurrent);
      console.error("Error toggling current:", error);
      toast.error("Could not update");
    } finally {
      setIsCurrentPending(false);
    }
  }, [userId, album?.id, isCurrent, isCurrentPending, setIsCurrent]);

  const handleReviewSubmit = async (rating: number, body: string) => {
    if (!userId || !album?.id) return;

    // Validate review
    const reviewResult = validateInput(reviewSchema, { rating, body });
    if (isValidationError(reviewResult)) {
      toast.error(reviewResult.error);
      return;
    }

    try {
      // Check if review already exists and if it changed
      const { data: existingReview } = await supabase
        .from("reviews")
        .select("id, rating, body")
        .eq("user_id", userId)
        .eq("album_id", album.id)
        .maybeSingle();

      const isNew = !existingReview;
      const hasChanged = existingReview && (
        existingReview.rating !== reviewResult.data.rating || 
        (existingReview.body || "") !== (reviewResult.data.body || "")
      );

      const { data, error } = await supabase
        .from("reviews")
        .upsert({
          user_id: userId,
          album_id: album.id,
          rating: reviewResult.data.rating,
          body: reviewResult.data.body,
        }, {
          onConflict: "user_id,album_id",
        })
        .select("*, profiles(username, avatar_url)")
        .single();

      if (error) throw error;

      // Only log activity for new reviews or when rating/body changed
      if (isNew || hasChanged) {
        await supabase.from("activities").insert({
          user_id: userId,
          type: "review",
          album_id: album.id,
          rating: reviewResult.data.rating,
        });
      }

      toast.success("Review saved");
      
      // Update user review
      setUserReview(data as Review);
      
      // Reload all reviews
      await reloadReviews();
      
      // Close sheet and switch to reviews tab
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.set("tab", "reviews");
        return next;
      });
    } catch (error) {
      console.error("Error saving review:", error);
      toast.error("Failed to save review");
    }
  };

  const handleAddToList = async (listId: string, containsAlbum: boolean) => {
    if (!userId || !album?.id) return;

    if (containsAlbum) {
      // Remove from list
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, containsAlbum: false } : list
      ));

      try {
        const { error } = await supabase
          .from("list_items")
          .delete()
          .eq("list_id", listId)
          .eq("album_id", album.id);

        if (error) throw error;

        toast.success("Removed from list");
        await reloadLists();
      } catch (error) {
        // Revert optimistic update on error
        setUserLists(prev => prev.map(list => 
          list.id === listId ? { ...list, containsAlbum: true } : list
        ));
        console.error("Error removing from list:", error);
        toast.error("Failed to remove from list");
      }
    } else {
      // Add to list
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, containsAlbum: true } : list
      ));

      try {
        // Get the max position in the list
        const { data: maxPosData } = await supabase
          .from("list_items")
          .select("position")
          .eq("list_id", listId)
          .order("position", { ascending: false })
          .limit(1)
          .maybeSingle();
        
        const nextPosition = maxPosData ? maxPosData.position + 1 : 0;

        const { error } = await supabase.from("list_items").insert({
          list_id: listId,
          album_id: album.id,
          position: nextPosition,
        });

        if (error) {
          if (error.code === "23505") {
            toast.error("Album already in list");
          } else {
            throw error;
          }
        } else {
          await supabase.from("activities").insert({
            user_id: userId,
            type: "list_add",
            album_id: album.id,
            list_id: listId,
          });

          toast.success("Added to list");
          await reloadLists();
        }
      } catch (error) {
        // Revert optimistic update on error
        setUserLists(prev => prev.map(list => 
          list.id === listId ? { ...list, containsAlbum: false } : list
        ));
        console.error("Error adding to list:", error);
        toast.error("Failed to add to list");
      }
    }
  };

  const handleCreateList = async (newListTitle: string) => {
    if (!userId || !album) return;

    // Validate title
    const titleResult = validateInput(listTitleSchema, newListTitle);
    if (isValidationError(titleResult)) {
      toast.error(titleResult.error);
      return;
    }

    try {
      const { data: newList, error: listError } = await supabase
        .from("lists")
        .insert({
          user_id: userId,
          title: titleResult.data,
        })
        .select()
        .single();

      if (listError) throw listError;

      // Add the album to the new list
      const { error: itemError } = await supabase.from("list_items").insert({
        list_id: newList.id,
        album_id: album.id,
        position: 0,
      });

      if (itemError) throw itemError;

      // Log both activities
      await supabase.from("activities").insert([
        {
          user_id: userId,
          type: "list_create",
          list_id: newList.id,
        },
        {
          user_id: userId,
          type: "list_add",
          album_id: album.id,
          list_id: newList.id,
        },
      ]);

      toast.success("List and album added");
      await reloadUserLists();
      await reloadLists();
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    }
  };

  const handleArtistClick = async () => {
    if (!album) return;
    
    try {
      // First, check if artist already exists by name (fast local lookup)
      const { data: existing } = await supabase
        .from("artists")
        .select("slug")
        .ilike("name", album.artist_name)
        .maybeSingle();

      if (existing) {
        navigate(`/artist/${existing.slug}`);
        return;
      }

      // Only call API if artist doesn't exist locally
      const artists = await searchArtists(album.artist_name);
      if (artists.length === 0) {
        toast.error("Artist not found");
        return;
      }

      const artistId = artists[0].artistId;
      const artistName = artists[0].name;

      // Generate slug and insert new artist
      const { data: slug } = await supabase.rpc('generate_artist_slug', {
        artist_name: artistName
      });

      const { data, error } = await supabase
        .from("artists")
        .insert({
          apple_music_id: artistId,
          name: artistName,
          slug: slug || '',
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        navigate(`/artist/${data.slug}`);
      }
    } catch (error) {
      console.error("Error navigating to artist:", error);
      toast.error("Could not load artist");
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!userId) return;
    
    try {
      await supabase
        .from("reviews")
        .delete()
        .eq("id", reviewId);
      
      toast.success("Review deleted");
      setUserReview(null);
      await reloadReviews();
    } catch (error) {
      console.error("Error deleting review:", error);
      toast.error("Failed to delete review");
    }
  };

  return {
    toggleFavorite,
    toggleCurrent,
    handleReviewSubmit,
    handleAddToList,
    handleCreateList,
    handleArtistClick,
    handleDeleteReview,
    isFavoritePending,
    isCurrentPending,
  };
}

