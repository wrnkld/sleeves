import { useState, useEffect } from "react";
import { Heart, Headphones, Check, PenLine, ListPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ReviewForm from "@/components/ReviewForm";
import AddToListDialog from "@/components/AddToListDialog";

interface AppleMusicData {
  appleId: string;
  artistName: string;
  albumTitle: string;
  artworkUrl: string;
  year: number;
}

interface AlbumContextMenuProps {
  children: React.ReactNode;
  albumId?: string;
  appleMusicData?: AppleMusicData;
  onStatusChange?: () => void;
}

const AlbumContextMenu = ({ children, albumId, appleMusicData, onStatusChange }: AlbumContextMenuProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [resolvedAlbumId, setResolvedAlbumId] = useState<string | null>(albumId || null);
  const [dialogAlbumId, setDialogAlbumId] = useState<string | null>(null);
  const [existingReview, setExistingReview] = useState<{ rating: number; body: string } | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [listDialogOpen, setListDialogOpen] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUser();
  }, []);

  useEffect(() => {
    setResolvedAlbumId(albumId || null);
  }, [albumId]);

  // Pre-fetch statuses for known albums when user is available
  useEffect(() => {
    if (userId && albumId) {
      fetchStatusesForAlbum(albumId);
    }
  }, [userId, albumId]);

  const ensureAlbumExists = async (): Promise<string | null> => {
    if (resolvedAlbumId) return resolvedAlbumId;
    if (!appleMusicData) return null;

    // Check if album exists by apple_music_id
    const { data: existing } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", appleMusicData.appleId)
      .maybeSingle();

    if (existing) {
      setResolvedAlbumId(existing.id);
      return existing.id;
    }

    // Create new album
    const { data: slug } = await supabase.rpc("generate_album_slug", {
      album_title: appleMusicData.albumTitle,
      artist_name: appleMusicData.artistName,
    });

    const { data: newAlbum, error } = await supabase
      .from("albums")
      .insert({
        apple_music_id: appleMusicData.appleId,
        album_title: appleMusicData.albumTitle,
        artist_name: appleMusicData.artistName,
        artwork_url: appleMusicData.artworkUrl,
        year: appleMusicData.year,
        slug: slug || "",
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error creating album:", error);
      return null;
    }

    setResolvedAlbumId(newAlbum.id);
    return newAlbum.id;
  };

  const fetchStatusesForAlbum = async (id: string) => {
    if (!userId || !id) return;

    const { data } = await supabase
      .from("statuses")
      .select("type")
      .eq("user_id", userId)
      .eq("album_id", id);

    if (data) {
      setIsFavorite(data.some(s => s.type === "favorite"));
      setIsCurrent(data.some(s => s.type === "current"));
    }

    const { data: reviewData } = await supabase
      .from("reviews")
      .select("rating, body")
      .eq("user_id", userId)
      .eq("album_id", id)
      .maybeSingle();

    setExistingReview(reviewData);
  };

  const fetchStatuses = async () => {
    const id = resolvedAlbumId || (appleMusicData ? await getAlbumIdIfExists() : null);
    if (id) {
      await fetchStatusesForAlbum(id);
    }
  };

  const getAlbumIdIfExists = async (): Promise<string | null> => {
    if (!appleMusicData) return null;
    const { data } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", appleMusicData.appleId)
      .maybeSingle();
    return data?.id || null;
  };

  const toggleFavorite = async () => {
    if (!userId) {
      toast.error("Sign in to add favorites");
      return;
    }

    const id = await ensureAlbumExists();
    if (!id) return;

    try {
      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast.success("Removed from favorites");
        onStatusChange?.();
      } else {
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "favorite",
          });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: id,
        });
        
        setIsFavorite(true);
        toast.success("Added to favorites");
        onStatusChange?.();
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Could not update");
    }
  };

  const toggleCurrent = async () => {
    if (!userId) {
      toast.error("Sign in to add to current");
      return;
    }

    const id = await ensureAlbumExists();
    if (!id) return;

    try {
      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast.success("Removed from current");
        onStatusChange?.();
      } else {
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "current",
          });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: id,
        });
        
        setIsCurrent(true);
        toast.success("Added to current");
        onStatusChange?.();
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Could not update");
    }
  };

  const handleWriteReview = async () => {
    if (!userId) {
      toast.error("Sign in to write a review");
      return;
    }
    
    const id = await ensureAlbumExists();
    if (!id) return;
    
    setDialogAlbumId(id);
    setReviewDialogOpen(true);
  };

  const handleReviewSubmit = async (rating: number, body: string) => {
    if (!userId || !dialogAlbumId) return;

    const { error } = await supabase
      .from("reviews")
      .upsert({
        user_id: userId,
        album_id: dialogAlbumId,
        rating,
        body,
      }, {
        onConflict: "user_id,album_id",
      });

    if (error) {
      console.error("Error saving review:", error);
      toast.error("Failed to save review");
      return;
    }

    // Log activity only for new reviews
    if (!existingReview) {
      await supabase.from("activities").insert({
        user_id: userId,
        type: "review",
        album_id: dialogAlbumId,
      });
    }

    toast.success("Review saved");
    setExistingReview({ rating, body });
    setReviewDialogOpen(false);
    onStatusChange?.();
  };

  const handleAddToList = async () => {
    if (!userId) {
      toast.error("Sign in to add to list");
      return;
    }
    
    const id = await ensureAlbumExists();
    if (!id) return;
    
    setDialogAlbumId(id);
    setListDialogOpen(true);
  };

  return (
    <>
      <ContextMenu onOpenChange={(open) => open && fetchStatuses()}>
        <ContextMenuTrigger asChild>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onClick={toggleFavorite} className="gap-2">
            <Heart className="h-4 w-4" />
            Favorite
            {isFavorite && <Check className="h-4 w-4 ml-auto" />}
          </ContextMenuItem>
          <ContextMenuItem onClick={toggleCurrent} className="gap-2">
            <Headphones className="h-4 w-4" />
            Current
            {isCurrent && <Check className="h-4 w-4 ml-auto" />}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={handleWriteReview} className="gap-2">
            <PenLine className="h-4 w-4" />
            {existingReview ? "Edit review" : "Write review"}
          </ContextMenuItem>
          <ContextMenuItem onClick={handleAddToList} className="gap-2">
            <ListPlus className="h-4 w-4" />
            Add to list
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{existingReview ? "Edit review" : "Write review"}</DialogTitle>
          </DialogHeader>
          <ReviewForm
            initialRating={existingReview?.rating || 0}
            initialBody={existingReview?.body || ""}
            onSubmit={handleReviewSubmit}
            onCancel={() => setReviewDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Add to List Dialog */}
      {userId && dialogAlbumId && (
        <AddToListDialog
          albumId={dialogAlbumId}
          userId={userId}
          open={listDialogOpen}
          onOpenChange={setListDialogOpen}
        />
      )}
    </>
  );
};

export default AlbumContextMenu;
