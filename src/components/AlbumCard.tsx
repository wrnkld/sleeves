import { useState } from "react";
import { Music, Heart, Headphones, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  coverUrl?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  /** Enable quick action buttons on hover */
  showQuickActions?: boolean;
  /** Initial favorite state */
  isFavorite?: boolean;
  /** Initial current state */
  isCurrent?: boolean;
  /** Callback when favorite is toggled - return true if action succeeded */
  onToggleFavorite?: (albumId: string) => Promise<boolean>;
  /** Callback when current is toggled - return true if action succeeded */
  onToggleCurrent?: (albumId: string) => Promise<boolean>;
}

const AlbumCard = ({
  id,
  title,
  artistName,
  year,
  coverUrl,
  href,
  onClick,
  showQuickActions = false,
  isFavorite: initialFavorite = false,
  isCurrent: initialCurrent = false,
  onToggleFavorite,
  onToggleCurrent,
}: AlbumCardProps) => {
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [isCurrent, setIsCurrent] = useState(initialCurrent);
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Allow Ctrl+click / Cmd+click to open in new tab naturally
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onToggleFavorite) return;
    
    const previousState = isFavorite;
    setIsFavorite(!isFavorite); // Optimistic update
    
    const success = await onToggleFavorite(id);
    if (!success) {
      setIsFavorite(previousState); // Revert on failure
    }
  };

  const handleCurrentClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onToggleCurrent) return;
    
    const previousState = isCurrent;
    setIsCurrent(!isCurrent); // Optimistic update
    
    const success = await onToggleCurrent(id);
    if (!success) {
      setIsCurrent(previousState); // Revert on failure
    }
  };

  return (
    <a 
      href={href || "#"}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="block cursor-pointer hover:bg-accent transition-colors duration-300 ease-in-out overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
    >
      <div className="max-w-40 mx-auto">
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
          
          {/* Quick action buttons or year */}
          {showQuickActions && isHovered ? (
            <TooltipProvider delayDuration={300}>
              <div className="flex gap-1 justify-center pt-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleFavoriteClick}
                      className={`h-7 w-7 rounded-lg transition-colors duration-200 ${
                        isFavorite ? "bg-accent text-primary" : "bg-transparent"
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5" />
                      {isFavorite && <Check className="w-2.5 h-2.5 ml-0.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{isFavorite ? "Remove from favorites" : "Add to favorites"}</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCurrentClick}
                      className={`h-7 w-7 rounded-lg transition-colors duration-200 ${
                        isCurrent ? "bg-accent text-primary" : "bg-transparent"
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5" />
                      {isCurrent && <Check className="w-2.5 h-2.5 ml-0.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{isCurrent ? "Remove from current" : "Add to current"}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </TooltipProvider>
          ) : (
            <p className="text-xs md:text-sm text-muted-foreground">{year || '—'}</p>
          )}
        </div>
      </div>
    </a>
  );
};

export default AlbumCard;
