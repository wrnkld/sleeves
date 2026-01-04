import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface QuickRatingEntry {
  id: string;
  rating: number;
  comment: string | null;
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
  onSubmit: (rating: number, comment: string) => Promise<void>;
  onDelete: () => Promise<void>;
}

/**
 * Quick rating component with 5-star rating and short comment.
 * Shows a feed of ratings from other users below.
 */
const QuickRating = ({
  quickRatings,
  userQuickRating,
  userId,
  onSubmit,
  onDelete,
}: QuickRatingProps) => {
  const navigate = useNavigate();
  const [rating, setRating] = useState<number>(userQuickRating?.rating || 0);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState(userQuickRating?.comment || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(!userQuickRating);

  // Sync state when userQuickRating changes
  useEffect(() => {
    if (userQuickRating) {
      setRating(userQuickRating.rating);
      setComment(userQuickRating.comment || "");
      setIsEditing(false);
    } else {
      setRating(0);
      setComment("");
      setIsEditing(true);
    }
  }, [userQuickRating]);

  const handleStarClick = (value: number, isHalf: boolean) => {
    const newRating = isHalf ? value - 0.5 : value;
    setRating(newRating);
    if (!isEditing) setIsEditing(true);
  };

  const handleSubmit = async () => {
    if (rating === 0) return;
    setIsSubmitting(true);
    try {
      await onSubmit(rating, comment);
      setIsEditing(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setIsSubmitting(true);
    try {
      await onDelete();
      setRating(0);
      setComment("");
      setIsEditing(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayRating = hoverRating !== null ? hoverRating : rating;

  // Other users' ratings (excluding current user)
  const otherRatings = quickRatings.filter((r) => r.user_id !== userId);

  const renderStars = (
    currentRating: number,
    interactive: boolean,
    size: "sm" | "md" = "md"
  ) => {
    const starSize = size === "sm" ? "w-3 h-3" : "w-5 h-5";
    
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = currentRating >= star;
          const isHalf = currentRating >= star - 0.5 && currentRating < star;

          return (
            <div key={star} className="relative">
              {/* Background star (empty) */}
              <Star className={cn(starSize, "text-muted-foreground/30")} />

              {/* Filled portion */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: isFull ? "100%" : isHalf ? "50%" : "0%" }}
              >
                <Star className={cn(starSize, "fill-primary text-primary")} />
              </div>

              {/* Interactive click areas */}
              {interactive && (
                <>
                  <button
                    type="button"
                    className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
                    onClick={() => handleStarClick(star, true)}
                    onMouseEnter={() => setHoverRating(star - 0.5)}
                    onMouseLeave={() => setHoverRating(null)}
                    aria-label={`Rate ${star - 0.5} stars`}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
                    onClick={() => handleStarClick(star, false)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    aria-label={`Rate ${star} stars`}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* User's rating input (only if logged in) */}
      {userId && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {renderStars(displayRating, isEditing, "md")}
            {rating > 0 && (
              <span className="text-sm text-muted-foreground">{rating}</span>
            )}
          </div>

          {isEditing && (
            <>
              <Textarea
                placeholder="Add a quick thought (optional, max 280 chars)"
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, 280))}
                className="resize-none h-20 text-sm"
                maxLength={280}
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {comment.length}/280
                </span>
                <div className="flex gap-2">
                  {userQuickRating && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setRating(userQuickRating.rating);
                        setComment(userQuickRating.comment || "");
                        setIsEditing(false);
                      }}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={handleSubmit}
                    disabled={rating === 0 || isSubmitting}
                  >
                    {isSubmitting ? "Saving..." : userQuickRating ? "Update" : "Rate"}
                  </Button>
                </div>
              </div>
            </>
          )}

          {!isEditing && userQuickRating && (
            <div className="space-y-2">
              {userQuickRating.comment && (
                <p className="text-sm text-muted-foreground">
                  {userQuickRating.comment}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="text-destructive hover:text-destructive"
                >
                  Delete
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Other users' ratings feed */}
      {otherRatings.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-border">
          {otherRatings.map((entry) => (
            <div key={entry.id} className="flex gap-3">
              <a
                href={`/u/${entry.profiles.username}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  navigate(`/u/${entry.profiles.username}`);
                }}
              >
                <Avatar className="w-6 h-6">
                  <AvatarImage src={entry.profiles.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {entry.profiles.username[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </a>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`/u/${entry.profiles.username}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey) return;
                      e.preventDefault();
                      navigate(`/u/${entry.profiles.username}`);
                    }}
                    className="text-sm font-medium hover:underline"
                  >
                    {entry.profiles.username}
                  </a>
                  {renderStars(entry.rating, false, "sm")}
                </div>
                {entry.comment && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {entry.comment}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state when not logged in and no ratings */}
      {!userId && otherRatings.length === 0 && (
        <p className="text-sm text-muted-foreground">No ratings yet</p>
      )}
    </div>
  );
};

export default QuickRating;
