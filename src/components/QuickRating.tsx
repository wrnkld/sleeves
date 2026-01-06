import { useState } from "react";
import { Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface QuickRatingEntry {
  id: string;
  rating: number;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
}

interface QuickRatingProps {
  quickRatings: QuickRatingEntry[];
  userQuickRating: QuickRatingEntry | null;
  userId: string | null;
  userProfile?: {
    username: string;
    avatar_url: string | null;
  } | null;
  onSubmit: (rating: number) => Promise<void>;
  onDelete: () => Promise<void>;
}

/**
 * Quick rating component - simple list format.
 * Current user at top (editable), others below (display only).
 */
const QuickRating = ({
  quickRatings,
  userQuickRating,
  userId,
  userProfile,
  onSubmit,
  onDelete,
}: QuickRatingProps) => {
  const navigate = useNavigate();
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentRating = userQuickRating?.rating || 0;
  const displayRating = hoverRating !== null ? hoverRating : currentRating;

  // Other users' ratings (excluding current user)
  const otherRatings = quickRatings.filter((r) => r.user_id !== userId);

  const handleStarClick = async (value: number, isHalf: boolean) => {
    const newRating = isHalf ? value - 0.5 : value;
    
    // If clicking the same rating or 0, delete it
    if (newRating === currentRating || newRating === 0) {
      if (currentRating > 0) {
        setIsSubmitting(true);
        try {
          await onDelete();
        } finally {
          setIsSubmitting(false);
        }
      }
      return;
    }
    
    // Otherwise save the new rating
    setIsSubmitting(true);
    try {
      await onSubmit(newRating);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = (
    rating: number,
    interactive: boolean,
    size: "sm" | "md" = "md"
  ) => {
    const starSize = size === "sm" ? "w-3 h-3" : "w-4 h-4";
    const displayValue = interactive && hoverRating !== null ? hoverRating : rating;

    return (
      <TooltipProvider delayDuration={0}>
        <div className="flex gap-0.5 items-center">
          {/* Zero/clear zone - clickable area to the left of stars */}
          {interactive && !isSubmitting && (
            <Tooltip open={hoverRating === 0}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="w-3 h-4 cursor-pointer -mr-1"
                  onClick={() => handleStarClick(0, false)}
                  onMouseEnter={() => setHoverRating(0)}
                  onMouseLeave={() => setHoverRating(null)}
                  aria-label="Clear rating"
                />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Clear</p>
              </TooltipContent>
            </Tooltip>
          )}
          {[1, 2, 3, 4, 5].map((star) => {
            const isFull = displayValue >= star;
            const isHalf = displayValue >= star - 0.5 && displayValue < star;

            return (
              <div key={star} className="relative">
                {/* Background star (empty) */}
                <Star className={cn(starSize, "text-muted-foreground/30")} />

                {/* Filled portion */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: isFull ? "100%" : isHalf ? "50%" : "0%" }}
                >
                  <Star className={cn(starSize, "fill-foreground text-foreground")} />
                </div>

                {/* Interactive click areas with individual tooltips */}
                {interactive && !isSubmitting && (
                  <>
                    <Tooltip open={hoverRating === star - 0.5}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                          onClick={() => handleStarClick(star, true)}
                          onMouseEnter={() => setHoverRating(star - 0.5)}
                          onMouseLeave={() => setHoverRating(null)}
                          aria-label={`Rate ${star - 0.5} stars`}
                        />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs">{star - 0.5} {star - 0.5 === 1 ? 'star' : 'stars'}</p>
                      </TooltipContent>
                    </Tooltip>
                    <Tooltip open={hoverRating === star}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                          onClick={() => handleStarClick(star, false)}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(null)}
                          aria-label={`Rate ${star} stars`}
                        />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs">{star} {star === 1 ? 'star' : 'stars'}</p>
                      </TooltipContent>
                    </Tooltip>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </TooltipProvider>
    );
  };

  const RatingRow = ({
    username,
    avatarUrl,
    rating,
    interactive = false,
    linkable = true,
  }: {
    username: string;
    avatarUrl: string | null;
    rating: number;
    interactive?: boolean;
    linkable?: boolean;
  }) => {
    const displayName = username || "Loading…";
    const fallbackChar = displayName[0] ? displayName[0].toUpperCase() : "?";

    return (
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-2">
          {linkable ? (
            <>
              <a
                href={`/u/${username}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  navigate(`/u/${username}`);
                }}
                className="hover:opacity-80 transition-opacity"
              >
                <Avatar className="w-6 h-6">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback className="text-xs">{fallbackChar}</AvatarFallback>
                </Avatar>
              </a>
              <a
                href={`/u/${username}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  navigate(`/u/${username}`);
                }}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {displayName}
              </a>
            </>
          ) : (
            <>
              <Avatar className="w-6 h-6">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback className="text-xs">{fallbackChar}</AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground">{displayName}</span>
            </>
          )}
        </div>
        <div className={cn(isSubmitting && interactive && "opacity-50")}>
          {renderStars(rating, interactive)}
        </div>
      </div>
    );
  };

  // If not logged in, just show other ratings
  if (!userId) {
    if (otherRatings.length === 0) {
      return <p className="text-sm text-muted-foreground py-4">No ratings yet</p>;
    }
    
    return (
      <div className="divide-y divide-border">
        {otherRatings.map((entry) => (
          <RatingRow
            key={entry.id}
            username={entry.profiles.username}
            avatarUrl={entry.profiles.avatar_url}
            rating={entry.rating}
          />
        ))}
      </div>
    );
  }

  // Logged in - show current user at top, then others
  const currentUserUsername = userQuickRating?.profiles?.username || userProfile?.username || "";
  const currentUserAvatar = userQuickRating?.profiles?.avatar_url || userProfile?.avatar_url || null;
  const currentUserLinkable = currentUserUsername.length > 0;

  return (
    <div className="divide-y divide-border">
      {/* Current user - always at top with interactive stars */}
      <RatingRow
        username={currentUserUsername}
        avatarUrl={currentUserAvatar}
        rating={displayRating}
        interactive={true}
        linkable={currentUserLinkable}
      />
      {/* Other users' ratings */}
      {otherRatings.map((entry) => (
        <RatingRow
          key={entry.id}
          username={entry.profiles.username}
          avatarUrl={entry.profiles.avatar_url}
          rating={entry.rating}
        />
      ))}
    </div>
  );
};

export default QuickRating;
