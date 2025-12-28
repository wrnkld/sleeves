import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Music, Trash2, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Link } from "react-router-dom";

interface ReviewDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  review: {
    id: string;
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
  canDelete?: boolean;
  onDelete?: () => Promise<void>;
  hideAlbumInfo?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
}

export function ReviewDetailSheet({
  open,
  onOpenChange,
  review,
  album,
  user,
  canDelete,
  onDelete,
  hideAlbumInfo,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
}: ReviewDetailSheetProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete();
      onOpenChange(false);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setShowDeleteConfirm(false);
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
        {showDeleteConfirm ? (
          <>
            <DialogHeader>
              <DialogTitle>Delete review</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete your review.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-row justify-start">
              <Button 
                size="sm" 
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Review</DialogTitle>
            </DialogHeader>
            
            <div className="mt-4 space-y-4">
              {/* Album Info - only show when not on album page */}
              {!hideAlbumInfo && (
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
              )}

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
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((value) => {
                    const isFull = value <= review.rating;
                    const isHalf = !isFull && value - 0.5 <= review.rating;
                    return (
                      <div key={value} className="relative w-5 h-5">
                        <Star className="w-5 h-5 fill-muted-foreground/40 absolute" strokeWidth={0} />
                        {isFull && (
                          <Star className="w-5 h-5 fill-foreground absolute" strokeWidth={0} />
                        )}
                        {isHalf && (
                          <div className="absolute overflow-hidden w-[50%] h-full">
                            <Star className="w-5 h-5 fill-foreground" strokeWidth={0} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Review Body */}
              {review.body && (
                <div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{review.body}</p>
                </div>
              )}

            </div>

            <DialogFooter className="flex-row justify-between">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                  Done
                </Button>
                {(onPrevious || onNext) && (
                  <>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg"
                      onClick={onPrevious}
                      disabled={!hasPrevious}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg"
                      onClick={onNext}
                      disabled={!hasNext}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
              {canDelete && onDelete && (
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-8 w-8 rounded-lg"
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
