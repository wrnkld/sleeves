import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import ReviewCard from "./ReviewCard";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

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
}

const ReviewGrid = ({ 
  reviews, 
  variant, 
  onReviewClick, 
  emptyMessage = "No reviews yet.",
  isOwner = false,
}: ReviewGridProps) => {
  const navigate = useNavigate();

  const handleEditClick = (review: Review) => {
    // Navigate to album detail page with edit=true param to auto-open edit modal
    if (review.albums?.slug) {
      navigate(`/album/${review.albums.slug}?edit=true`);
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
  );
};

export default ReviewGrid;