import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import ReviewCard from "./ReviewCard";
import ReviewForm from "./ReviewForm";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Review {
  id: string;
  rating: number;
  body?: string | null;
  user_id?: string;
  profiles?: {
    username: string;
    avatar_url?: string | null;
  };
  albums?: {
    id: string;
    album_title: string;
    artist_name: string;
    artwork_url?: string | null;
    slug?: string;
  };
}

interface ReviewGridProps {
  reviews: Review[];
  variant: "album" | "profile";
  onReviewClick?: (review: Review) => void;
  emptyMessage?: string;
  isOwner?: boolean;
  onReviewUpdated?: () => void;
}

const ReviewGrid = ({ 
  reviews, 
  variant, 
  onReviewClick, 
  emptyMessage = "No reviews yet.",
  isOwner = false,
  onReviewUpdated
}: ReviewGridProps) => {
  const navigate = useNavigate();
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEditClick = (review: Review) => {
    setEditingReview(review);
    setShowDeleteConfirm(false);
    setEditDialogOpen(true);
  };

  const handleSave = async (rating: number, body: string) => {
    if (!editingReview) return;

    try {
      const { error } = await supabase
        .from("reviews")
        .update({ rating, body: body || null })
        .eq("id", editingReview.id);

      if (error) throw error;

      toast.success("Review saved");
      setEditDialogOpen(false);
      onReviewUpdated?.();
      
      // Navigate to album detail page
      if (editingReview.albums?.slug) {
        navigate(`/album/${editingReview.albums.slug}`);
      }
    } catch (error) {
      console.error("Error updating review:", error);
      toast.error("Failed to save review");
    }
  };

  const handleDelete = async () => {
    if (!editingReview) return;

    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("reviews")
        .delete()
        .eq("id", editingReview.id);

      if (error) throw error;

      toast.success("Review deleted");
      setEditDialogOpen(false);
      onReviewUpdated?.();
    } catch (error) {
      console.error("Error deleting review:", error);
      toast.error("Failed to delete review");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (reviews.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
        {reviews.map((review) => {
          if (isOwner && variant === "profile") {
            return (
              <ContextMenu key={review.id}>
                <ContextMenuTrigger>
                  <ReviewCard
                    id={review.id}
                    rating={review.rating}
                    body={review.body}
                    album={{
                      id: review.albums?.id || "",
                      album_title: review.albums?.album_title || "",
                      artist_name: review.albums?.artist_name || "",
                      artwork_url: review.albums?.artwork_url,
                    }}
                    onClick={() => onReviewClick?.(review)}
                  />
                </ContextMenuTrigger>
                <ContextMenuContent className="w-48">
                  <ContextMenuItem
                    onClick={() => handleEditClick(review)}
                    className="cursor-pointer flex items-center"
                  >
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit review
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          }

          return (
            <ReviewCard
              key={review.id}
              id={review.id}
              rating={review.rating}
              body={review.body}
              user={variant === "album" && review.profiles ? {
                username: review.profiles.username,
                avatar_url: review.profiles.avatar_url,
              } : undefined}
              album={variant === "profile" && review.albums ? {
                id: review.albums.id,
                album_title: review.albums.album_title,
                artist_name: review.albums.artist_name,
                artwork_url: review.albums.artwork_url,
              } : undefined}
              onClick={() => onReviewClick?.(review)}
            />
          );
        })}
      </div>

      {/* Edit Review Dialog */}
      {editingReview && (
        <Dialog open={editDialogOpen} onOpenChange={(open) => {
          if (!open) {
            setShowDeleteConfirm(false);
          }
          setEditDialogOpen(open);
        }}>
          <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
            {showDeleteConfirm ? (
              <>
                <DialogHeader>
                  <DialogTitle>Delete review</DialogTitle>
                  <DialogDescription>
                    This action cannot be undone. This will permanently delete your review.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex-row justify-start">
                  <Button 
                    size="sm" 
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? "Deleting..." : "Delete"}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowDeleteConfirm(false)}
                  >
                    Cancel
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>Edit review</DialogTitle>
                </DialogHeader>
                <div className="mt-6">
                  <ReviewForm
                    initialRating={editingReview.rating}
                    initialBody={editingReview.body || ""}
                    onSubmit={handleSave}
                    onCancel={() => setEditDialogOpen(false)}
                    onDelete={() => setShowDeleteConfirm(true)}
                  />
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};

export default ReviewGrid;