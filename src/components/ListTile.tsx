import { useNavigate } from "react-router-dom";
import { ListPlus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAvatarColor } from "@/lib/avatar-utils";

interface ListTileProps {
  id: string;
  slug?: string;
  title: string;
  artworkUrl?: string | null;
  albumCount?: number;
  /** Show owner info (for non-owner views or feed) */
  ownerUsername?: string;
  /** Show user avatar on the right (for feed context) */
  showUser?: boolean;
  userAvatarUrl?: string | null;
  userId?: string;
  /** Custom click handler */
  onClick?: (e: React.MouseEvent) => void;
  /** Custom href */
  href?: string;
}

const ListTile = ({
  id,
  slug,
  title,
  artworkUrl,
  albumCount = 0,
  ownerUsername,
  showUser = false,
  userAvatarUrl,
  userId,
  onClick,
  href,
}: ListTileProps) => {
  const navigate = useNavigate();

  const listPath = `/list/${slug || id}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (onClick) {
      onClick(e);
    } else {
      navigate(listPath);
    }
  };

  const handleAvatarClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (ownerUsername) {
      navigate(`/u/${ownerUsername}`);
    }
  };

  return (
    <a
      href={href || listPath}
      onClick={handleClick}
      className="block group"
    >
      {/* Grey square container with generous padding */}
      <div className="aspect-square bg-tile-surface p-12 sm:p-14 md:p-16 lg:p-[4.5rem] transition-all duration-300 group-hover:bg-accent">
        {/* List artwork with shadow */}
        <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-background flex items-center justify-center text-muted-foreground">
              <ListPlus className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      {/* Metadata row below the tile */}
      <div className={`pt-3 px-1 ${showUser ? 'flex items-start justify-between gap-2' : ''}`}>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{title}</p>
          <p className="text-sm text-muted-foreground truncate">
            {albumCount} {albumCount === 1 ? "album" : "albums"}
            {ownerUsername && !showUser ? ` · ${ownerUsername}` : ""}
          </p>
        </div>

        {/* Right: user avatar (only in feed context) */}
        {showUser && ownerUsername && (
          <button
            onClick={handleAvatarClick}
            className="flex-shrink-0 hover:opacity-80 transition-opacity"
          >
            <Avatar className="w-8 h-8">
              {userAvatarUrl && <AvatarImage src={userAvatarUrl} />}
              <AvatarFallback className={`text-xs text-white ${userId ? getAvatarColor(userId) : ""}`}>
                {ownerUsername?.[0]?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
          </button>
        )}
      </div>
    </a>
  );
};

export default ListTile;
