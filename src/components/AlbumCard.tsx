import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Music, Heart, Headphones, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import ListDropdown from "./ListDropdown";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  /** Optional extra content rendered below the year line (e.g., star rating) */
  footer?: React.ReactNode;
  coverUrl?: string;
  slug?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  /** Enable quick action buttons on hover */
  showQuickActions?: boolean;
  /** Favorite state */
  isFavorite?: boolean;
  /** Current state */
  isCurrent?: boolean;
  /** Callback when favorite is toggled - return true if action succeeded */
  onToggleFavorite?: (albumId: string) => Promise<boolean>;
  /** Callback when current is toggled - return true if action succeeded */
  onToggleCurrent?: (albumId: string) => Promise<boolean>;
  /** User ID for list dropdown */
  userId?: string;
  /** Called when this album is removed from a list */
  onAlbumRemovedFromList?: (listId: string, albumId: string) => void;
  /** 
   * Optional callback to resolve Apple Music ID → database UUID.
   * If provided, `id` is treated as an Apple Music ID for list operations.
   */
  getDbAlbumId?: (appleId: string) => Promise<string | null>;
}

const AlbumCard = ({
  id,
  title,
  artistName,
  year,
  footer,
  coverUrl,
  slug,
  href,
  onClick,
  showQuickActions = false,
  isFavorite: propFavorite = false,
  isCurrent: propCurrent = false,
  onToggleFavorite,
  onToggleCurrent,
  userId,
  onAlbumRemovedFromList,
  getDbAlbumId,
}: AlbumCardProps) => {
  const navigate = useNavigate();
  const [isFavorite, setIsFavorite] = useState(propFavorite);
  const [isCurrent, setIsCurrent] = useState(propCurrent);
  const [isHovered, setIsHovered] = useState(false);
  const [isListMenuOpen, setIsListMenuOpen] = useState(false);
  const isMobile = useIsMobile();

  // Sync local state with props when they change (after async fetch)
  useEffect(() => {
    setIsFavorite(propFavorite);
  }, [propFavorite]);

  useEffect(() => {
    setIsCurrent(propCurrent);
  }, [propCurrent]);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (onClick) {
      onClick(e);
    } else if (slug) {
      navigate(`/album/${slug}`);
    }
  };

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onToggleFavorite) return;
    
    const previousState = isFavorite;
    const newState = !isFavorite;
    setIsFavorite(newState); // Optimistic update
    
    const success = await onToggleFavorite(id);
    if (success) {
      toast.success(newState ? "Added to favorites" : "Removed from favorites");
    } else {
      setIsFavorite(previousState); // Revert on failure
    }
  };

  const handleCurrentClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onToggleCurrent) return;
    
    const previousState = isCurrent;
    const newState = !isCurrent;
    setIsCurrent(newState); // Optimistic update
    
    const success = await onToggleCurrent(id);
    if (success) {
      toast.success(newState ? "Added to currents" : "Removed from currents");
    } else {
      setIsCurrent(previousState); // Revert on failure
    }
  };

  return (
    <a 
      href={href || (slug ? `/album/${slug}` : "#")}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative block cursor-pointer"
    >
      {/* Grey square container with generous padding */}
      <div className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14 transition-colors duration-300 group-hover:bg-tile-surface/80">
        {/* Album artwork with shadow */}
        <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
          {coverUrl ? (
            <img 
              src={coverUrl} 
              alt={`${title} by ${artistName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-background flex items-center justify-center text-muted-foreground">
              <Music className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      {/* Metadata row below the tile */}
      <div className="pt-3 px-1">
        <p className="text-sm font-medium truncate">{title}</p>
        <div className="flex items-baseline gap-1.5 text-sm text-muted-foreground">
          <span className="truncate min-w-0">{artistName}</span>
          {year && <span className="flex-shrink-0">· {year}</span>}
        </div>
        {footer ? <div className="pt-1">{footer}</div> : null}
      </div>
      
      {/* Quick action buttons - desktop only */}
      {showQuickActions && (isHovered || isListMenuOpen) && !isMobile && (
        <div className="absolute bottom-16 left-0 right-0 z-20 flex justify-center animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4 duration-300">
          <TooltipProvider delayDuration={300}>
            <div className="flex gap-2 justify-center">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    onClick={handleCurrentClick}
                    className={`h-8 rounded-lg transition-colors duration-200 border-border bg-background ${
                      isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8"
                    }`}
                  >
                    <Headphones className="w-4 h-4 flex-shrink-0" />
                    {isCurrent && <Check className="w-3 h-3 flex-shrink-0" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isCurrent ? "Remove from currents" : "Add to currents"}</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    onClick={handleFavoriteClick}
                    className={`h-8 rounded-lg transition-colors duration-200 border-border bg-background ${
                      isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8"
                    }`}
                  >
                    <Heart className="w-4 h-4 flex-shrink-0" />
                    {isFavorite && <Check className="w-3 h-3 flex-shrink-0" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isFavorite ? "Remove from favorites" : "Add to favorites"}</p>
                </TooltipContent>
              </Tooltip>

              {userId && (
                <ListDropdown
                  albumId={id}
                  userId={userId}
                  onOpenChange={setIsListMenuOpen}
                  onAlbumRemovedFromList={onAlbumRemovedFromList}
                  getDbAlbumId={getDbAlbumId}
                />
              )}
            </div>
          </TooltipProvider>
        </div>
      )}
    </a>
  );
};

export default AlbumCard;
