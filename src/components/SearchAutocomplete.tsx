import { useRef, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { MagnifyingGlass, Heart, Headphones, MusicNote, X, ListPlus, Plus, Check } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSearchAutocomplete, AlbumWithStatus } from "@/hooks/useSearchAutocomplete";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import CreateListDialog from "@/components/CreateListDialog";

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
interface UserList {
  id: string;
  title: string;
  hasAlbum: boolean;
}

export function SearchAutocomplete({ userId }: SearchAutocompleteProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [hoverIndex, setHoverIndex] = useState(-1);
  const [listMenuAlbum, setListMenuAlbum] = useState<{ albumId: string; appleId: string } | null>(null);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [pendingAlbumForNewList, setPendingAlbumForNewList] = useState<string | null>(null);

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

  // Load user lists when dropdown opens
  const loadUserLists = async (albumId: string) => {
    if (!userId) return;
    setListsLoading(true);
    try {
      // Get user's lists
      const { data: lists } = await supabase
        .from("lists")
        .select("id, title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      // Get which lists already have this album
      const { data: listItems } = await supabase
        .from("list_items")
        .select("list_id")
        .eq("album_id", albumId);

      const listIdsWithAlbum = new Set((listItems || []).map(item => item.list_id));

      setUserLists((lists || []).map(list => ({
        ...list,
        hasAlbum: listIdsWithAlbum.has(list.id)
      })));
    } catch (error) {
      console.error("Error loading lists:", error);
    } finally {
      setListsLoading(false);
    }
  };

  // Toggle album in list
  const handleToggleList = async (listId: string, hasAlbum: boolean) => {
    if (!listMenuAlbum) return;
    
    try {
      if (hasAlbum) {
        // Remove from list
        await supabase
          .from("list_items")
          .delete()
          .eq("list_id", listId)
          .eq("album_id", listMenuAlbum.albumId);
        toast.success("Removed from list");
      } else {
        // Add to list
        const { data: maxPosData } = await supabase
          .from("list_items")
          .select("position")
          .eq("list_id", listId)
          .order("position", { ascending: false })
          .limit(1)
          .maybeSingle();
        
        const nextPosition = maxPosData ? maxPosData.position + 1 : 0;

        await supabase.from("list_items").insert({
          list_id: listId,
          album_id: listMenuAlbum.albumId,
          position: nextPosition,
        });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: listMenuAlbum.albumId,
          list_id: listId,
        });
        toast.success("Added to list");
      }

      // Update local state
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, hasAlbum: !hasAlbum } : list
      ));
    } catch (error) {
      console.error("Error toggling list:", error);
      toast.error("Failed to update list");
    }
  };

  const handleNewListClick = () => {
    if (listMenuAlbum) {
      setPendingAlbumForNewList(listMenuAlbum.albumId);
      setCreateListOpen(true);
    }
  };

  const handleListCreated = async () => {
    // After creating a new list, the album should be added to it
    // The CreateListDialog navigates to the new list, so we just close things
    setPendingAlbumForNewList(null);
    setListMenuAlbum(null);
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
          <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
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
              <X size={14} />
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
                          <MusicNote size={16} />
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
                                weight={album.status.isFavorite ? "fill" : "regular"}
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
                              <Headphones size={16} weight={album.status.isCurrent ? "fill" : "regular"} />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <p>{album.status.isCurrent ? "Remove from current" : "Add to current"}</p>
                          </TooltipContent>
                        </Tooltip>
                        <DropdownMenu
                          onOpenChange={async (open) => {
                            if (open) {
                              const albumId = album.dbId || await ensureAlbumExists(album);
                              if (albumId) {
                                setListMenuAlbum({ albumId, appleId: album.appleId });
                                loadUserLists(albumId);
                              }
                            } else {
                              setListMenuAlbum(null);
                            }
                          }}
                        >
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  onClick={(e) => e.stopPropagation()}
                                  className="p-1.5 rounded-md transition-colors duration-300 ease-in-out text-muted-foreground hover:text-foreground hover:bg-accent"
                                >
                                  <ListPlus size={16} />
                                </button>
                              </DropdownMenuTrigger>
                            </TooltipTrigger>
                            <TooltipContent side="top">
                              <p>Add to list</p>
                            </TooltipContent>
                          </Tooltip>
                          <DropdownMenuContent 
                            align="end" 
                            className="w-48 bg-popover z-[100]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <DropdownMenuItem onClick={handleNewListClick}>
                              <Plus size={14} className="mr-2" />
                              New List
                            </DropdownMenuItem>
                            {userLists.length > 0 && <DropdownMenuSeparator />}
                            {listsLoading ? (
                              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                Loading...
                              </div>
                            ) : (
                              userLists.map((list) => (
                                <DropdownMenuItem
                                  key={list.id}
                                  onClick={() => handleToggleList(list.id, list.hasAlbum)}
                                  className="flex items-center justify-between"
                                >
                                  <span className="truncate">{list.title}</span>
                                  {list.hasAlbum && <Check size={14} className="ml-2 flex-shrink-0" />}
                                </DropdownMenuItem>
                              ))
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </li>
                ))}
              </TooltipProvider>
            </ul>
          )}
        </div>
      )}

      {/* Create List Dialog */}
      {userId && (
        <CreateListDialog
          userId={userId}
          open={createListOpen}
          onOpenChange={setCreateListOpen}
          onListCreated={handleListCreated}
        />
      )}
    </div>
  );
}
