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
        <div className="flex gap-1 mt-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              className="transition-colors"
            >
              <Star
                className={`w-4 h-4 ${value <= rating ? "fill-foreground text-foreground" : "fill-muted-foreground/40 text-muted-foreground/40"}`}
              />
            </button>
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
