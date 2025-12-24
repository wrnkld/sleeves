import * as React from "react";
import { Star, Music } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export interface ReviewCardProps extends React.HTMLAttributes<HTMLDivElement> {
  id: string;
  rating: number;
  body?: string | null;
  // For album page reviews (show user)
  user?: {
    username: string;
    avatar_url?: string | null;
  };
  // For profile page reviews (show album)
  album?: {
    id: string;
    album_title: string;
    artist_name: string;
    artwork_url?: string | null;
  };
  onClick?: () => void;
}

const ReviewCard = React.forwardRef<HTMLDivElement, ReviewCardProps>(
  ({ id, rating, body, user, album, onClick, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        onClick={onClick}
        className={cn(
          "border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent transition-colors py-4 px-3 md:py-16 md:px-10",
          className
        )}
        {...props}
      >
        {/* Show user avatar for album page reviews */}
        {user && (
          <div className="flex items-center justify-center mb-3">
            <Avatar className="w-8 h-8">
              {user.avatar_url && (
                <AvatarImage src={user.avatar_url} alt={user.username} />
              )}
              <AvatarFallback className="text-sm">
                {user.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        {/* Show album artwork for profile page reviews */}
        {album && (
          <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
            {album.artwork_url ? (
              <img
                src={album.artwork_url}
                alt={album.album_title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <Music size={48} />
              </div>
            )}
          </div>
        )}

        <div className="space-y-1 text-center">
          {user && (
            <p className="text-xs md:text-sm text-muted-foreground truncate">
              {user.username}
            </p>
          )}
          {album && (
            <>
              <p className="text-xs md:text-sm text-muted-foreground truncate">{album.artist_name}</p>
              <p className="text-sm md:text-base font-medium truncate">{album.album_title}</p>
            </>
          )}
          <div className="flex items-center justify-center gap-0.5">
            {[1, 2, 3, 4, 5].map((value) => {
              const isFull = value <= rating;
              const isHalf = !isFull && value - 0.5 <= rating;
              return (
                <div key={value} className="relative w-4 h-4">
                  <Star className="w-4 h-4 fill-muted-foreground/40 absolute" strokeWidth={0} />
                  {isFull && (
                    <Star className="w-4 h-4 fill-foreground absolute" strokeWidth={0} />
                  )}
                  {isHalf && (
                    <div className="absolute overflow-hidden w-[50%] h-full">
                      <Star className="w-4 h-4 fill-foreground" strokeWidth={0} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {body && (
            <p className="text-xs md:text-sm mt-2 line-clamp-2">{body}</p>
          )}
        </div>
      </div>
    );
  }
);
ReviewCard.displayName = "ReviewCard";

export default ReviewCard;
