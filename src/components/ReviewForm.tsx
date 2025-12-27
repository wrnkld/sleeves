import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ReviewFormProps {
  initialRating?: number;
  initialBody?: string;
  onSubmit: (rating: number, body: string) => Promise<void>;
  onCancel?: () => void;
  onDelete?: () => void;
}

const ReviewForm = ({ initialRating = 0, initialBody = "", onSubmit, onCancel, onDelete }: ReviewFormProps) => {
  const [rating, setRating] = useState(initialRating);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [body, setBody] = useState(initialBody);
  const [loading, setLoading] = useState(false);

  const displayRating = hoverRating !== null ? hoverRating : rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return;
    
    setLoading(true);
    try {
      await onSubmit(rating, body);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Rating</Label>
        <TooltipProvider delayDuration={0}>
          <div className="flex gap-0.5 mt-2" onMouseLeave={() => setHoverRating(null)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <div key={value} className="relative w-5 h-5">
                {/* Left half - half star */}
                {value === 1 ? (
                  <button
                    type="button"
                    onClick={() => setRating(0.5)}
                    onMouseEnter={() => setHoverRating(0.5)}
                    className="absolute left-0 top-0 w-1/2 h-full z-10 cursor-pointer"
                    aria-label="0.5 stars"
                  />
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setRating(value - 0.5)}
                        onMouseEnter={() => setHoverRating(value - 0.5)}
                        className="absolute left-0 top-0 w-1/2 h-full z-10 cursor-pointer"
                        aria-label={`${value - 0.5} stars`}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">{value - 0.5}</p>
                    </TooltipContent>
                  </Tooltip>
                )}
                {/* Right half - full star */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setRating(value)}
                      onMouseEnter={() => setHoverRating(value)}
                      className="absolute right-0 top-0 w-1/2 h-full z-10 cursor-pointer"
                      aria-label={`${value} stars`}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">{value}</p>
                  </TooltipContent>
                </Tooltip>
                {/* Background star (grey) */}
                <Star className="w-5 h-5 fill-muted-foreground/40 text-muted-foreground/40 absolute top-0 left-0" strokeWidth={0} />
                {/* Filled star with clip for half */}
                {displayRating >= value - 0.5 && (
                  <Star 
                    className="w-5 h-5 fill-foreground text-foreground absolute top-0 left-0" 
                    strokeWidth={0}
                    style={{ 
                      clipPath: displayRating >= value ? 'none' : 'inset(0 50% 0 0)' 
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </TooltipProvider>
      </div>
      <div>
        <Label htmlFor="review-body">Review</Label>
        <Textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your thoughts about this album..."
          rows={4}
          className="mt-2"
        />
      </div>
      <div className="flex justify-between">
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={rating === 0 || loading}>
            {loading ? "Saving..." : "Save"}
          </Button>
          {onCancel && (
            <Button type="button" size="sm" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
        {onDelete && (
          <Button type="button" size="sm" variant="outline" onClick={onDelete}>
            Delete review
          </Button>
        )}
      </div>
    </form>
  );
};

export default ReviewForm;
