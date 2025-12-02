import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";

interface ReviewFormProps {
  initialRating?: number;
  initialBody?: string;
  onSubmit: (rating: number, body: string) => Promise<void>;
  onCancel?: () => void;
}

const ReviewForm = ({ initialRating = 0, initialBody = "", onSubmit, onCancel }: ReviewFormProps) => {
  const [rating, setRating] = useState(initialRating);
  const [body, setBody] = useState(initialBody);
  const [loading, setLoading] = useState(false);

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
        <div className="flex gap-0.5 mt-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <div key={value} className="relative">
              {/* Left half - half star */}
              <button
                type="button"
                onClick={() => setRating(value - 0.5)}
                className="absolute left-0 top-0 w-1/2 h-full z-10"
                aria-label={`${value - 0.5} stars`}
              />
              {/* Right half - full star */}
              <button
                type="button"
                onClick={() => setRating(value)}
                className="absolute right-0 top-0 w-1/2 h-full z-10"
                aria-label={`${value} stars`}
              />
              <Star
                className={`w-5 h-5 ${
                  value <= rating 
                    ? "fill-foreground text-foreground" 
                    : value - 0.5 === rating
                    ? "fill-foreground text-foreground [clip-path:inset(0_50%_0_0)]"
                    : "fill-muted-foreground/40 text-muted-foreground/40"
                }`}
              />
              {/* Half-filled overlay */}
              {value - 0.5 === rating && (
                <Star
                  className="w-5 h-5 fill-muted-foreground/40 text-muted-foreground/40 absolute top-0 left-0 [clip-path:inset(0_0_0_50%)]"
                />
              )}
            </div>
          ))}
        </div>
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
    </form>
  );
};

export default ReviewForm;
