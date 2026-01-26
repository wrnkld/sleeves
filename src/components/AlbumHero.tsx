import { Heart, ListPlus, Headphones, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface UserList {
  id: string;
  title: string;
  containsAlbum: boolean;
}

interface AlbumHeroProps {
  artworkUrl?: string;
  albumTitle: string;
  artistName: string;
  year?: number;
  onArtistClick: () => void;
  // Actions
  userId?: string;
  isFavorite: boolean;
  isCurrent: boolean;
  isFavoritePending: boolean;
  isCurrentPending: boolean;
  isNavigating: boolean;
  userLists: UserList[];
  onToggleFavorite: () => void;
  onToggleCurrent: () => void;
  onAddToList: (listId: string, contains: boolean) => void;
  onCreateList: () => void;
}

/**
 * Full-bleed album hero with 50/50 split:
 * Left: Album artwork (square)
 * Right: Metadata + actions (square)
 */
const AlbumHero = ({
  artworkUrl,
  albumTitle,
  artistName,
  year,
  onArtistClick,
  userId,
  isFavorite,
  isCurrent,
  isFavoritePending,
  isCurrentPending,
  isNavigating,
  userLists,
  onToggleFavorite,
  onToggleCurrent,
  onAddToList,
  onCreateList,
}: AlbumHeroProps) => {
  return (
    <div className="w-full">
      <div className="grid grid-cols-2">
        {/* Left: Album Art - maintains aspect ratio */}
        <div className="aspect-square bg-muted">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={`${albumTitle} by ${artistName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              No cover
            </div>
          )}
        </div>

        {/* Right: Metadata - matches left square */}
        <div className="aspect-square bg-secondary/30 flex flex-col justify-center px-6 md:px-8">
          <div className="space-y-2">
            <p
              className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
              onClick={onArtistClick}
            >
              {artistName}
            </p>
            <h1 className="text-xl md:text-2xl lg:text-3xl font-bold leading-tight">
              {albumTitle}
            </h1>
            <p className="text-sm text-muted-foreground">{year || "—"}</p>
          </div>

          {/* Action buttons */}
          {userId && (
            <TooltipProvider>
              <div className="flex gap-2 mt-6">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      onClick={onToggleCurrent}
                      disabled={isCurrentPending || isNavigating}
                      className={`h-8 rounded-md transition-colors duration-200 ${
                        isCurrent
                          ? "bg-accent text-primary px-2 gap-1"
                          : "w-8 bg-transparent"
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
                      onClick={onToggleFavorite}
                      disabled={isFavoritePending || isNavigating}
                      className={`h-8 rounded-md transition-colors duration-200 ${
                        isFavorite
                          ? "bg-accent text-primary px-2 gap-1"
                          : "w-8 bg-transparent"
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

                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 rounded-md"
                          disabled={isNavigating}
                        >
                          <ListPlus className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Add to list</p>
                    </TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="start" className="w-56 rounded-md">
                    <DropdownMenuItem onClick={onCreateList}>
                      New list
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {userLists.length === 0 ? (
                      <DropdownMenuItem disabled>No lists yet</DropdownMenuItem>
                    ) : (
                      userLists.map((list) => (
                        <DropdownMenuItem
                          key={list.id}
                          onClick={() => onAddToList(list.id, list.containsAlbum)}
                          className="flex items-center justify-between"
                        >
                          <span>{list.title}</span>
                          {list.containsAlbum && (
                            <Check className="w-4 h-4 text-muted-foreground" />
                          )}
                        </DropdownMenuItem>
                      ))
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </TooltipProvider>
          )}
        </div>
      </div>
    </div>
  );
};

export default AlbumHero;
