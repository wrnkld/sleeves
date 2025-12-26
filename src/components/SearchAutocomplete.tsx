import { useRef, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { MagnifyingGlass, Heart, Headphones, MusicNote, X, ListPlus } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSearchAutocomplete, AlbumWithStatus } from "@/hooks/useSearchAutocomplete";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import { cn } from "@/lib/utils";
import AddToListDialog from "@/components/AddToListDialog";

interface SearchAutocompleteProps {
  userId: string | null;
}

/**
 * Search input with autocomplete dropdown.
 * 
 * Features:
 * - Debounced Apple Music API search
 * - Keyboard navigation (up/down/enter/escape)
 * - Click outside to close
 * - Favorite/current action buttons per result
 * - Navigate to album on click
 */
export function SearchAutocomplete({ userId }: SearchAutocompleteProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [hoverIndex, setHoverIndex] = useState(-1);
  const [listDialogAlbumId, setListDialogAlbumId] = useState<string | null>(null);

  const {
    query,
    setQuery,
    results,
    isLoading,
    isOpen,
    setIsOpen,
    search,
    toggleFavorite,
    toggleCurrent,
    ensureAlbumExists,
  } = useSearchAutocomplete(userId);

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    search(value);
    setSelectedIndex(-1);
  };

  // Navigate to album
  const handleAlbumClick = useCallback(async (album: AlbumWithStatus) => {
    setIsOpen(false);
    setQuery("");
    await createOrNavigateToAlbum(album, navigate);
  }, [navigate, setIsOpen, setQuery]);

  // Handle form submit (navigate to full search page)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIndex >= 0 && results[selectedIndex]) {
      handleAlbumClick(results[selectedIndex]);
    } else if (query.trim()) {
      setIsOpen(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case "Escape":
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [setIsOpen]);

  // Handle action button clicks without closing dropdown
  const handleFavoriteClick = (e: React.MouseEvent, album: AlbumWithStatus) => {
    e.stopPropagation();
    toggleFavorite(album);
  };

  const handleCurrentClick = (e: React.MouseEvent, album: AlbumWithStatus) => {
    e.stopPropagation();
    toggleCurrent(album);
  };

  const handleListClick = async (e: React.MouseEvent, album: AlbumWithStatus) => {
    e.stopPropagation();
    const albumId = album.dbId || await ensureAlbumExists(album);
    if (albumId) {
      setListDialogAlbumId(albumId);
    }
  };

  // Clear the search input
  const handleClear = () => {
    setQuery("");
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative" id="onboarding-search">
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <MagnifyingGlass
            size={14}
            weight="bold"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={inputRef}
            type="text"
            placeholder="Search"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => query.trim() && results.length > 0 && setIsOpen(true)}
            enterKeyHint="search"
            className="bg-transparent border-0 pl-8 pr-7 focus-visible:ring-0 focus-visible:ring-offset-0 h-7 text-base md:text-sm w-48"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Clear search"
            >
              <X size={14} weight="bold" />
            </button>
          )}
        </div>
      </form>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-[calc(100%+6px)] left-1/2 -translate-x-1/2 w-80 bg-popover border border-border rounded-md shadow-lg z-50">
          {isLoading && results.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground text-center">
              Searching...
            </div>
          ) : results.length === 0 && query.trim() ? (
            <div className="p-4 text-sm text-muted-foreground text-center">
              No results found
            </div>
          ) : (
            <ul className="max-h-96 overflow-y-auto rounded-md">
              <TooltipProvider>
                {results.map((album, index) => (
                  <li
                    key={album.appleId}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 cursor-pointer transition-colors duration-300 ease-in-out",
                      index === selectedIndex ? "bg-accent" : index === hoverIndex ? "bg-accent/50" : ""
                    )}
                    onClick={() => handleAlbumClick(album)}
                    onMouseEnter={() => setHoverIndex(index)}
                    onMouseLeave={() => setHoverIndex(-1)}
                  >
                    {/* Album artwork */}
                    <div className="w-10 h-10 flex-shrink-0 bg-muted rounded overflow-hidden">
                      {album.artworkUrl ? (
                        <img
                          src={album.artworkUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <MusicNote size={16} weight="bold" />
                          </div>
                      )}
                    </div>

                    {/* Album info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{album.albumTitle}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {album.artistName} {album.year && `• ${album.year}`}
                      </p>
                    </div>

                    {/* Action buttons */}
                    {userId && (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={(e) => handleFavoriteClick(e, album)}
                              className={cn(
                                "p-1.5 rounded-md transition-colors duration-300 ease-in-out",
                                album.status.isFavorite
                                  ? "bg-accent"
                                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
                              )}
                            >
                              <Heart
                                size={16}
                                weight={album.status.isFavorite ? "fill" : "bold"}
                              />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <p>{album.status.isFavorite ? "Remove from favorites" : "Add to favorites"}</p>
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={(e) => handleCurrentClick(e, album)}
                              className={cn(
                                "p-1.5 rounded-md transition-colors duration-300 ease-in-out",
                                album.status.isCurrent
                                  ? "bg-accent"
                                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
                              )}
                            >
                              <Headphones
                                size={16}
                                weight={album.status.isCurrent ? "fill" : "bold"}
                              />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <p>{album.status.isCurrent ? "Remove from current" : "Add to current"}</p>
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={(e) => handleListClick(e, album)}
                              className="p-1.5 rounded-md transition-colors duration-300 ease-in-out text-muted-foreground hover:text-foreground hover:bg-accent"
                            >
                              <ListPlus size={16} weight="bold" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <p>Add to list</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    )}
                  </li>
                ))}
              </TooltipProvider>
            </ul>
          )}
        </div>
      )}

      {/* Add to List Dialog */}
      {listDialogAlbumId && userId && (
        <AddToListDialog
          albumId={listDialogAlbumId}
          userId={userId}
          open={!!listDialogAlbumId}
          onOpenChange={(open) => !open && setListDialogAlbumId(null)}
        />
      )}
    </div>
  );
}
