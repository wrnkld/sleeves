import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Star } from "lucide-react";

interface RatingDistributionProps {
  ratings: Array<{ rating: number }>;
  variant?: "default" | "tiny";
}

export function RatingDistribution({ ratings, variant = "default" }: RatingDistributionProps) {
  // Calculate distribution for half-star ratings (0.5 to 5.0)
  const ratingValues = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
  const distribution = ratingValues.map(rating => {
    const count = ratings.filter(r => r.rating === rating).length;
    return { rating, count };
  });

  const maxCount = Math.max(...distribution.map(d => d.count), 1);
  const totalRatings = ratings.length;
  
  // Calculate average rating
  const averageRating = totalRatings > 0 
    ? (ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(1)
    : "0.0";

  if (totalRatings === 0) return null;

  // Tiny variant - just bars and average score, inline
  if (variant === "tiny") {
    return (
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-end gap-1 cursor-default">
              <div className="flex items-end gap-px h-3">
                {distribution.map(({ rating, count }) => {
                  const heightPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  return (
                    <div
                      key={rating}
                      className="w-[3px] bg-foreground/70 rounded-t-[0.5px]"
                      style={{ 
                        height: `${heightPercentage}%`, 
                        minHeight: count > 0 ? '2px' : '1px' 
                      }}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-medium leading-none">{averageRating}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">{totalRatings} rating{totalRatings !== 1 ? 's' : ''} · avg {averageRating}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="flex items-end gap-1.5 md:gap-2">
      {/* Left: Single star */}
      <Star className="w-2.5 h-2.5 md:w-3 md:h-3 fill-foreground text-foreground self-end" />
      
      {/* Middle: Chart */}
      <TooltipProvider delayDuration={0}>
        <div className="flex items-end gap-px md:gap-0.5 h-8 md:h-12">
          {distribution.map(({ rating, count }) => {
            const heightPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
            
            return (
              <Tooltip key={rating}>
                <TooltipTrigger asChild>
                  <button className="flex items-end h-full focus:outline-none w-2 md:w-3">
                    <div
                      className="w-full bg-foreground hover:bg-foreground/80 transition-colors rounded-t-[1px]"
                      style={{ 
                        height: `${heightPercentage}%`, 
                        minHeight: count > 0 ? '3px' : '2px' 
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
      
      {/* Right: Score above 5 stars */}
      <div className="flex flex-col justify-between items-center h-8 md:h-12">
        <span className="text-sm md:text-lg font-medium leading-none">{averageRating}</span>
        <div className="flex gap-px md:gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="w-2.5 h-2.5 md:w-3 md:h-3 fill-foreground text-foreground" />
          ))}
        </div>
      </div>
    </div>
  );
}
