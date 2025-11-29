interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  profiles: {
    username: string;
  };
}

interface ReviewListProps {
  reviews: Review[];
}

const ReviewList = ({ reviews }: ReviewListProps) => {
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">No reviews yet.</p>;
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div key={review.id} className="border-b pb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-semibold">@{review.profiles.username}</span>
            <span className="text-yellow-500">
              {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
            </span>
            <span className="text-sm text-muted-foreground">
              {review.rating}/5
            </span>
          </div>
          {review.body && (
            <p className="text-sm">{review.body}</p>
          )}
        </div>
      ))}
    </div>
  );
};

export default ReviewList;
