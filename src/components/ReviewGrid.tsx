import ReviewCard from "./ReviewCard";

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
  };
}

interface ReviewGridProps {
  reviews: Review[];
  variant: "album" | "profile";
  onReviewClick?: (review: Review) => void;
  emptyMessage?: string;
}

const ReviewGrid = ({ reviews, variant, onReviewClick, emptyMessage = "No reviews yet." }: ReviewGridProps) => {
  if (reviews.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {reviews.map((review) => (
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
      ))}
    </div>
  );
};

export default ReviewGrid;
