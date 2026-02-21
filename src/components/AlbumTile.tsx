import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Music } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAvatarColor } from "@/lib/avatar-utils";

interface AlbumTileProps {
  albumId: string;
  albumTitle: string;
  artistName: string;
  year?: number | null;
  artworkUrl?: string | null;
  slug: string;
  /** Optional: show user avatar (for feed context) */
  showUser?: boolean;
  username?: string;
  userAvatarUrl?: string | null;
  userId?: string;
  /** Optional footer content (e.g., star rating) */
  footer?: React.ReactNode;
  /** Custom click handler - if not provided, navigates to album page */
  onClick?: (e: React.MouseEvent) => void;
  /** Custom href - if not provided, uses /album/{slug} */
  href?: string;
}

const AlbumTile = ({
  albumTitle,
  artistName,
  year,
  artworkUrl,
  slug,
  showUser = false,
  username,
  userAvatarUrl,
  userId,
  footer,
  onClick,
  href,
}: AlbumTileProps) => {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (onClick) {
      onClick(e);
    } else {
      navigate(href || `/album/${slug}`);
    }
  };

  const handleAvatarClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (username) {
      navigate(`/u/${username}`);
    }
  };

  return (
    <a
      href={href || `/album/${slug}`}
      onClick={handleClick}
      className="block group"
    >
      {/* Grey square container with generous padding */}
      <div className="aspect-square bg-tile-surface p-12 sm:p-14 md:p-16 lg:p-[4.5rem] transition-all duration-300 group-hover:bg-accent">
        {/* Album artwork with shadow */}
        <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
          {artworkUrl && !imgError ? (
            <img
              src={artworkUrl}
              alt={`${albumTitle} by ${artistName}`}
              className="w-full h-full object-cover"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full bg-background flex items-center justify-center text-muted-foreground">
              <Music className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      {/* Metadata row below the tile */}
      <div className={`pt-3 pb-4 px-1 ${showUser ? 'flex items-start justify-between gap-2' : ''}`}>
        {/* Left: artist on top, album (bold) + year underneath */}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground truncate">{artistName}</p>
          <div className="flex items-baseline gap-1.5 text-sm">
            <span className="font-medium truncate min-w-0">{albumTitle}</span>
            {year && <span className="text-muted-foreground flex-shrink-0">· {year}</span>}
          </div>
          {footer && <div className="pt-1">{footer}</div>}
        </div>

        {/* Right: user avatar (only in feed context) */}
        {showUser && username && (
          <button
            onClick={handleAvatarClick}
            className="flex-shrink-0 hover:opacity-80 transition-opacity"
          >
  <Avatar className="w-8 h-8">
              {userAvatarUrl && <AvatarImage src={userAvatarUrl} />}
              <AvatarFallback className={`text-xs text-white ${userId ? getAvatarColor(userId) : ""}`}>
                {username?.[0]?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
          </button>
        )}
      </div>
    </a>
  );
};

export default AlbumTile;
