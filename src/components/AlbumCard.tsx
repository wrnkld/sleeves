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
      className="group relative block cursor-pointer bg-muted hover:bg-foreground/10 transition-colors duration-300 ease-in-out"
    >
      {/* Perfect square container */}
      <div className="relative pb-[100%]">
        {/* Centered artwork with padding */}
        <div className="absolute inset-0 p-[16%]">
          <div className="w-full h-full shadow-xl">
            {coverUrl ? (
              <img 
                src={coverUrl} 
                alt={`${title} by ${artistName}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-muted-foreground/10 text-muted-foreground">
                <Music size={48} />
              </div>
            )}
          </div>
        </div>
      </div>
    </a>
  );
};

export default AlbumCard;
