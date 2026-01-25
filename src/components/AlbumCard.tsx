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
  footer?: React.ReactNode;
  coverUrl?: string;
  onClick?: (e: React.MouseEvent) => void;
  showQuickActions?: boolean;
  isFavorite?: boolean;
  isCurrent?: boolean;
  onToggleFavorite?: (albumId: string) => Promise<boolean>;
  onToggleCurrent?: (albumId: string) => Promise<boolean>;
  userId?: string;
  onAlbumRemovedFromList?: (listId: string, albumId: string) => void;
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

  useEffect(() => {
    setIsFavorite(propFavorite);
  }, [propFavorite]);

  useEffect(() => {
    setIsCurrent(propCurrent);
  }, [propCurrent]);

  const handleClick = (e: React.MouseEvent) => {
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
    setIsFavorite(newState);
    
    const success = await onToggleFavorite(id);
    if (success) {
      toast.success(newState ? "Added to favorites" : "Removed from favorites");
    } else {
      setIsFavorite(previousState);
    }
  };

  const handleCurrentClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onToggleCurrent) return;
    
    const previousState = isCurrent;
    const newState = !isCurrent;
    setIsCurrent(newState);
    
    const success = await onToggleCurrent(id);
    if (success) {
      toast.success(newState ? "Added to currents" : "Removed from currents");
    } else {
      setIsCurrent(previousState);
    }
  };

  const showOverlay = isHovered || isListMenuOpen;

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
      className="group relative cursor-pointer bg-muted"
    >
      {/* Force square aspect ratio */}
      <div className="w-full pb-[100%] relative">
        {/* Absolutely positioned content to fill the square */}
        <div className="absolute inset-0 flex items-center justify-center p-[12%]">
          {/* Album artwork with shadow */}
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${title} by ${artistName}`}
              className="w-full h-full object-cover shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-background text-muted-foreground shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
              <Music size={48} />
            </div>
          )}
        </div>

        {/* Hover overlay with metadata */}
        <div
          className={`absolute inset-0 bg-black/65 flex flex-col items-center justify-center text-center transition-opacity duration-300 ease-in-out ${
            showOverlay ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <div className="px-4 space-y-1 max-w-full">
            <p className="text-xs sm:text-sm text-white/80 truncate">{artistName}</p>
            <p className="text-sm sm:text-base font-medium text-white truncate">{title}</p>
            <p className="text-xs sm:text-sm text-white/60">{year || "—"}</p>
            {footer && <div className="pt-1 text-white/80">{footer}</div>}
          </div>
        </div>

        {/* Quick action buttons */}
        {showQuickActions && showOverlay && !isMobile && (
          <div className="absolute top-3 right-3 z-20 flex gap-1.5 animate-in fade-in-0 duration-200">
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    onClick={handleCurrentClick}
                    className={`h-7 rounded-md bg-white/90 hover:bg-white text-foreground ${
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
                    className={`h-7 rounded-md bg-white/90 hover:bg-white text-foreground ${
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
    </div>
  );
};

export default AlbumCard;
