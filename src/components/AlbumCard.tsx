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

  const handleClick = (e: React.MouseEvent) => {
    // Allow Ctrl+click / Cmd+click to open in new tab naturally
    if (e.metaKey || e.ctrlKey) return;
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
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick(e as unknown as React.MouseEvent);
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative block cursor-pointer aspect-square overflow-hidden"
    >
      {/* Album artwork - full bleed */}
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={`${title} by ${artistName}`}
          className="w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
          <Music size={48} />
        </div>
      )}

      {/* Gradient overlay - always present but more visible on hover */}
      <div
        className={`absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent transition-opacity duration-300 ease-in-out ${
          isHovered || isListMenuOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Metadata - visible on hover */}
      <div
        className={`absolute bottom-0 left-0 right-0 p-3 sm:p-4 text-white transition-all duration-300 ease-in-out ${
          isHovered || isListMenuOpen
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-2"
        }`}
      >
        <p className="text-xs sm:text-sm text-white/80 truncate">{artistName}</p>
        <p className="text-sm sm:text-base font-medium truncate">{title}</p>
        <p className="text-xs sm:text-sm text-white/60">{year || "—"}</p>
        {footer && <div className="pt-1">{footer}</div>}
      </div>

      {/* Quick action buttons - desktop only */}
      {showQuickActions && (isHovered || isListMenuOpen) && !isMobile && (
        <div className="absolute top-3 right-3 z-20 flex gap-1.5 animate-in fade-in-0 zoom-in-95 duration-200">
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  onClick={handleCurrentClick}
                  className={`h-7 rounded-md transition-colors duration-200 bg-white/90 hover:bg-white text-foreground ${
                    isCurrent ? "px-2 gap-1" : "w-7"
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5 flex-shrink-0" />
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
                  variant="secondary"
                  onClick={handleFavoriteClick}
                  className={`h-7 rounded-md transition-colors duration-200 bg-white/90 hover:bg-white text-foreground ${
                    isFavorite ? "px-2 gap-1" : "w-7"
                  }`}
                >
                  <Heart className="w-3.5 h-3.5 flex-shrink-0" />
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
                variant="light"
              />
            )}
          </TooltipProvider>
        </div>
      )}
    </div>
  );
};

export default AlbumCard;
