interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  profiles: {
    username: string;
  };
}

interface Album {
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

interface ReviewListProps {
  reviews: Review[];
  album: Album;
}

const ReviewList = ({ reviews, album }: ReviewListProps) => {
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">No reviews yet.</p>;
  }

  return (
    <div className="border border-border">
      {reviews.map((review) => (
        <div key={review.id} className="flex border-b border-border last:border-b-0">
          {/* Album info cell on left */}
          <div className="w-64 flex-shrink-0 border-r border-border p-8">
            <div className="w-40 h-40 bg-muted mx-auto mb-4">
              {album.artwork_url ? (
                <img 
                  src={album.artwork_url} 
                  alt={`${album.album_title} by ${album.artist_name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No cover
                </div>
              )}
            </div>
            <div className="space-y-1 text-center">
              <p className="text-sm text-muted-foreground truncate">{album.artist_name}</p>
              <p className="font-medium truncate">{album.album_title}</p>
              <p className="text-sm text-muted-foreground">{album.year || '—'}</p>
            </div>
          </div>

          {/* Review content on right */}
          <div className="flex-1 p-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="font-semibold">@{review.profiles.username}</span>
              <span className="flex gap-1">
                {[1, 2, 3, 4, 5].map((value) => {
                  const isFull = value <= review.rating;
                  const isHalf = !isFull && value - 0.5 <= review.rating;
                  const isEmpty = !isFull && !isHalf;
                  return (
                    <span key={value} className="relative inline-block w-4 h-4">
                      {isEmpty && <span className="text-muted-foreground/40">★</span>}
                      {isFull && <span className="text-foreground">★</span>}
                      {isHalf && (
                        <>
                          <span className="absolute left-0 overflow-hidden w-[50%] h-full">
                            <span className="text-foreground">★</span>
                          </span>
                          <span className="absolute right-0 overflow-hidden w-[50%] h-full">
                            <span className="text-muted-foreground/40 inline-block -translate-x-[100%]">★</span>
                          </span>
                        </>
                      )}
                    </span>
                  );
                })}
              </span>
              <span className="text-sm text-muted-foreground">
                {review.rating}/5
              </span>
            </div>
            {review.body && (
              <p className="text-sm leading-relaxed">{review.body}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ReviewList;
