interface RatingDistributionProps {
  reviews: Array<{ rating: number }>;
}

export function RatingDistribution({ reviews }: RatingDistributionProps) {
  // Calculate distribution
  const distribution = [5, 4, 3, 2, 1].map(rating => {
    const count = reviews.filter(r => r.rating === rating).length;
    return { rating, count };
  });

  const maxCount = Math.max(...distribution.map(d => d.count), 1);
  const totalReviews = reviews.length;

  if (totalReviews === 0) return null;

  return (
    <div className="space-y-2">
      {distribution.map(({ rating, count }) => {
        const percentage = (count / maxCount) * 100;
        
        return (
          <div key={rating} className="flex items-center gap-3">
            <div className="flex items-center gap-1 w-16 text-sm">
              <span className="text-yellow-500">{"★".repeat(rating)}</span>
            </div>
            <div className="flex-1 h-6 bg-muted rounded-sm overflow-hidden">
              <div
                className="h-full bg-foreground transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="text-sm text-muted-foreground w-12 text-right">
              {count}
            </span>
          </div>
        );
      })}
    </div>
  );
}
