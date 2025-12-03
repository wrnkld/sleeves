import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Music } from "lucide-react";
import { Link } from "react-router-dom";

interface ReviewDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: {
    rating: number;
    body: string | null;
    created_at: string;
  };
  album: {
    album_title: string;
    artist_name: string;
    artwork_url?: string | null;
    year?: number;
  };
  user: {
    id: string;
    username: string;
    avatar_url?: string | null;
  };
}

export function ReviewDetailSheet({
  open,
  onOpenChange,
  review,
  album,
  user,
}: ReviewDetailSheetProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Review</DialogTitle>
        </DialogHeader>
        
        <div className="mt-4 space-y-4">
          {/* Album Info */}
          <div className="flex gap-4">
            <div className="w-24 h-24 bg-muted flex-shrink-0">
              {album.artwork_url ? (
                <img
                  src={album.artwork_url}
                  alt={album.album_title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Music size={32} />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-sm text-muted-foreground truncate">{album.artist_name}</p>
              <p className="font-medium truncate">{album.album_title}</p>
              {album.year && (
                <p className="text-sm text-muted-foreground">{album.year}</p>
              )}
            </div>
          </div>

          {/* User & Rating */}
          <div className="flex items-center justify-between">
            <Link to={`/u/${user.username}`} className="flex items-center gap-2 hover:text-foreground transition-colors">
              <Avatar className="w-8 h-8">
                {user.avatar_url && (
                  <AvatarImage src={user.avatar_url} alt={user.username} />
                )}
                <AvatarFallback className="text-xs">
                  {user.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{user.username}</span>
            </Link>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <span
                  key={value}
                  className={value <= review.rating ? "text-foreground" : "text-muted-foreground/40"}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          {/* Review Body */}
          {review.body && (
            <div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{review.body}</p>
            </div>
          )}

          {!review.body && (
            <p className="text-sm text-muted-foreground italic">No written review.</p>
          )}
        </div>

        <DialogFooter className="flex-row justify-start">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
