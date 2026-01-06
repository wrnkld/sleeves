import { useState, useEffect } from "react";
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
    // Allow Ctrl+click / Cmd+click to open in new tab naturally
    if (e.metaKey || e.ctrlKey) return;
    // Always prevent default first to stop anchor navigation
    e.preventDefault();
    if (onClick) {
      onClick(e);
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
      href={href || "#"}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative block cursor-pointer hover:bg-hover-overlay transition-colors duration-300 ease-in-out rounded-none border border-border -mr-[1px] -mb-[1px] px-4 py-8 sm:px-6 sm:py-10 md:py-16 md:px-10 shadow-none gradient-border-grid"
    >
      <div className="max-w-32 sm:max-w-36 md:max-w-40 mx-auto">
        <div className="aspect-square bg-muted mb-3">
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt={`${title} by ${artistName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Music size={48} />
          </div>
        )}
        </div>
        <div className="space-y-1 text-center">
          <p className="text-xs md:text-sm text-muted-foreground truncate">{artistName}</p>
          <p className="text-sm md:text-base font-medium truncate">{title}</p>
          <p className="text-xs md:text-sm text-muted-foreground">{year || '—'}</p>
          {footer ? <div className="pt-1 flex justify-center">{footer}</div> : null}
        </div>
      </div>
      
      {/* Quick action buttons - desktop only */}
      {showQuickActions && (isHovered || isListMenuOpen) && !isMobile && (
        <div className="absolute bottom-1 md:bottom-5 left-0 right-0 flex justify-center animate-fade-in-up">
          <TooltipProvider delayDuration={300}>
            <div className="flex gap-2 justify-center">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    onClick={handleCurrentClick}
                    className={`h-8 rounded-lg transition-colors duration-200 border-border ${
                      isCurrent
                        ? "bg-accent text-primary px-2 gap-1"
                        : "w-8 bg-card hover:bg-card hover:text-foreground"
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
                    className={`h-8 rounded-lg transition-colors duration-200 border-border ${
                      isFavorite
                        ? "bg-accent text-primary px-2 gap-1"
                        : "w-8 bg-card hover:bg-card hover:text-foreground"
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
