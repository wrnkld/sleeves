import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RatingDistributionProps {
  reviews: Array<{ rating: number }>;
}

export function RatingDistribution({ reviews }: RatingDistributionProps) {
  // Calculate distribution for ratings 1-5
  const distribution = [1, 2, 3, 4, 5].map(rating => {
    const count = reviews.filter(r => r.rating === rating).length;
    return { rating, count };
  });

  const maxCount = Math.max(...distribution.map(d => d.count), 1);
  const totalReviews = reviews.length;
  
  // Calculate average rating
  const averageRating = totalReviews > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
    : "0.0";

  if (totalReviews === 0) return null;

  return (
    <div className="flex items-center justify-center gap-6">
      {/* Star icon */}
      <div className="text-primary">
        <span className="text-2xl">★</span>
      </div>

      {/* Chart */}
      <TooltipProvider>
        <div className="flex items-end gap-2 h-24">
          {distribution.map(({ rating, count }) => {
            const heightPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
            
            return (
              <Tooltip key={rating}>
                <TooltipTrigger asChild>
                  <div className="flex flex-col items-center gap-1 cursor-default">
                    <div className="w-8 flex items-end" style={{ height: '80px' }}>
                      <div
                        className="w-full bg-foreground/80 hover:bg-foreground transition-colors rounded-t-sm"
                        style={{ height: `${heightPercentage}%`, minHeight: count > 0 ? '4px' : '0px' }}
                      />
                    </div>
                    <span className="text-xs text-yellow-500">
                      {"★".repeat(rating)}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{count} {count === 1 ? 'review' : 'reviews'}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>

      {/* Average rating */}
      <div className="flex items-center gap-2">
        <span className="text-2xl font-bold">{averageRating}</span>
        <div className="text-yellow-500 text-sm">
          {"★".repeat(5)}
        </div>
      </div>
    </div>
  );
}
