import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Star } from "lucide-react";

interface RatingDistributionProps {
  reviews: Array<{ rating: number }>;
}

export function RatingDistribution({ reviews }: RatingDistributionProps) {
  // Calculate distribution for half-star ratings (0.5 to 5.0)
  const ratings = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
  const distribution = ratings.map(rating => {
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
    <div className="flex flex-col gap-2">
      {/* Average rating */}
      <div className="flex items-center gap-2">
        <span className="text-base font-medium">{averageRating}</span>
        <div className="flex gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="w-3 h-3 fill-foreground text-foreground" />
          ))}
        </div>
      </div>
      
      {/* Chart with labels */}
      <div className="flex items-end gap-1">
        <span className="text-xs text-muted-foreground mb-0.5">1 star</span>
        <TooltipProvider delayDuration={0}>
          <div className="flex items-end gap-0.5" style={{ height: '48px' }}>
            {distribution.map(({ rating, count }, index) => {
              const heightPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
              
              return (
                <Tooltip key={rating}>
                  <TooltipTrigger asChild>
                    <button className="flex items-end h-full focus:outline-none w-3">
                      <div
                        className="w-full bg-foreground/20 hover:bg-foreground/40 transition-colors"
                        style={{ 
                          height: `${heightPercentage}%`, 
                          minHeight: count > 0 ? '3px' : '0px' 
                        }}
                      />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">{rating} {rating === 1 ? 'star' : 'stars'} · {count}</p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>
        <span className="text-xs text-muted-foreground mb-0.5">5 stars</span>
      </div>
    </div>
  );
}
