import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import ReviewForm from "@/components/ReviewForm";
import { toast } from "sonner";

interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  albums: {
    id: string;
    album_title: string;
    artist_name: string;
    artwork_url: string | null;
    slug: string;
  };
}

interface EditReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: Review;
  currentUserId: string;
  onReviewUpdated: () => void;
}

const EditReviewDialog = ({
  open,
  onOpenChange,
  review,
  currentUserId,
  onReviewUpdated,
}: EditReviewDialogProps) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeletingReview, setIsDeletingReview] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setShowDeleteConfirm(false);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
                onClick={async () => {
                  setIsDeletingReview(true);
                  try {
                    await supabase
                      .from("reviews")
                      .delete()
                      .eq("id", review.id);
                    toast.success("Review deleted");
                    onReviewUpdated();
                    onOpenChange(false);
                  } catch (error) {
                    console.error("Error deleting review:", error);
                    toast.error("Failed to delete review");
                  } finally {
                    setIsDeletingReview(false);
                    setShowDeleteConfirm(false);
                  }
                }}
                disabled={isDeletingReview}
              >
                {isDeletingReview ? "Deleting..." : "Delete"}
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
                initialRating={review.rating}
                initialBody={review.body || ""}
                onSubmit={async (rating, body) => {
                  if (!currentUserId) return;
                  try {
                    await supabase
                      .from("reviews")
                      .update({ rating, body: body || null })
                      .eq("id", review.id);
                    toast.success("Review saved");
                    onReviewUpdated();
                    onOpenChange(false);
                  } catch (error) {
                    console.error("Error updating review:", error);
                    toast.error("Failed to save review");
                  }
                }}
                onCancel={() => onOpenChange(false)}
                onDelete={() => setShowDeleteConfirm(true)}
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditReviewDialog;
