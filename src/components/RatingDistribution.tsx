import { useState } from "react";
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
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);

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

  const hoveredData = hoveredRating !== null 
    ? distribution.find(d => d.rating === hoveredRating) 
    : null;

  const tooltipLabel = hoveredData
    ? `${hoveredData.rating} ${hoveredData.rating === 1 ? 'star' : 'stars'} · ${hoveredData.count}`
    : "";

  // Tiny variant - wider bars with single tooltip
  if (variant === "tiny") {
    return (
      <TooltipProvider delayDuration={0}>
        <Tooltip key={hoveredRating} open={hoveredRating !== null}>
          <TooltipTrigger asChild>
            <div 
              className="flex items-end gap-[3px] h-5"
              onMouseLeave={() => setHoveredRating(null)}
            >
              {distribution.map(({ rating, count }) => {
                const heightPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                return (
                  <button 
                    key={rating}
                    className="flex items-end h-full focus:outline-none"
                    onMouseEnter={() => setHoveredRating(rating)}
                  >
                    <div
                      className="w-1.5 bg-foreground rounded-t-[1px]"
                      style={{ 
                        height: `${heightPercentage}%`, 
                        minHeight: count > 0 ? '3px' : '2px' 
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </TooltipTrigger>
          <TooltipContent 
            side="top" 
            align="center" 
            sideOffset={8} 
            avoidCollisions={false}
            className="pointer-events-none"
          >
            <p className="text-xs">{tooltipLabel}</p>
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
        <Tooltip key={hoveredRating} open={hoveredRating !== null}>
          <TooltipTrigger asChild>
            <div 
              className="flex items-end gap-px md:gap-0.5 h-8 md:h-12"
              onMouseLeave={() => setHoveredRating(null)}
            >
              {distribution.map(({ rating, count }) => {
                const heightPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                
                return (
                  <button 
                    key={rating}
                    className="flex items-end h-full focus:outline-none w-2 md:w-3"
                    onMouseEnter={() => setHoveredRating(rating)}
                  >
                    <div
                      className="w-full bg-foreground rounded-t-[1px]"
                      style={{ 
                        height: `${heightPercentage}%`, 
                        minHeight: count > 0 ? '3px' : '2px' 
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </TooltipTrigger>
          <TooltipContent 
            side="top" 
            align="center" 
            sideOffset={8} 
            avoidCollisions={false}
            className="pointer-events-none"
          >
            <p className="text-xs">{tooltipLabel}</p>
          </TooltipContent>
        </Tooltip>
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
