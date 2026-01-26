import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAlbumColor } from "@/hooks/useAlbumColor";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId } from "@/lib/album-utils";
import { supabase } from "@/integrations/supabase/client";
import { Heart, ListPlus, Headphones, Check, Loader2 } from "lucide-react";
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
import FullScreenLoader from "@/components/FullScreenLoader";
import EditorialNotes from "@/components/EditorialNotes";
import CreateListDialog from "@/components/CreateListDialog";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id: string;
}

interface AlbumDetails {
  editorialNotes?: string;
  tracks: {
    id: string;
    name: string;
    durationMs: number;
    trackNumber: number;
    previewUrl: string | null;
  }[];
}

const formatDuration = (ms: number): string => {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const TrackList = ({ 
  tracks, 
  loading, 
  hoverColor 
}: { 
  tracks?: AlbumDetails["tracks"]; 
  loading?: boolean;
  hoverColor?: string;
}) => {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!tracks || tracks.length === 0) {
    return <p className="text-muted-foreground py-4 text-center">No tracks available</p>;
  }

  return (
    <div className="space-y-0">
      {tracks.map((track) => (
        <div
          key={track.id}
          className="relative flex items-center gap-3 py-2 px-3 transition-colors duration-200"
          style={{ 
            ['--track-hover' as string]: hoverColor || 'hsl(var(--muted))' 
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = hoverColor || 'hsl(var(--muted))'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}
        >
          <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />
          <span className="text-muted-foreground text-sm w-5 shrink-0 flex items-center justify-center">
            {track.trackNumber}
          </span>
          <span className="text-sm flex-1 min-w-0">{track.name}</span>
          <span className="text-muted-foreground text-sm shrink-0">
            {formatDuration(track.durationMs)}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * Album detail page component.
 * 
 * Features:
 * - Album information and artwork
 * - User actions (favorite, current, add to list)
 * - Quick rating with short comments
 * - Currents and Favorites tabs showing users
 * - Lists containing this album
 * - Album details from Apple Music (editorial notes, tracks)
 */
const Album = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const appleId = searchParams.get("aid");

  // When opening an album in a new tab from Apple Music results, we may need to
  // create the album first and/or re-fetch even if the slug matches.
  const albumExistsRef = useRef(false);
  const [albumReloadToken, setAlbumReloadToken] = useState(0);
  const [isResolvingAid, setIsResolvingAid] = useState(false);

  // Use custom hooks for data and actions
  const {
    album,
    loading,
    isNavigating,
    isFavorite,
    isCurrent,
    userId,
    reviews,
    lists,
    userLists,
    albumDetails,
    loadingDetails,
    currentUsers,
    favoriteUsers,
    setIsFavorite,
    setIsCurrent,
    setUserLists,
    reloadLists,
    reloadUserLists,
    reloadStatusUsers,
  } = useAlbum(id, albumReloadToken);

  useEffect(() => {
    albumExistsRef.current = !!album;
  }, [album]);

  useEffect(() => {
    if (!id || !appleId) return;

    let cancelled = false;
    setIsResolvingAid(true);

    (async () => {
      try {
        const slug = await ensureAlbumExistsByAppleId(appleId);

        if (cancelled) return;

        // If the canonical DB slug differs, redirect.
        if (slug && slug !== id) {
          navigate(`/album/${slug}`, { replace: true });
          return;
        }

        // If the slug matches, we may have already queried before the insert finished.
        // Force a refetch once.
        if (!albumExistsRef.current) {
          setAlbumReloadToken((t) => t + 1);
        }
      } catch {
        // If creation fails, fall back to the normal "Album not found" state.
      } finally {
        if (!cancelled) setIsResolvingAid(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, appleId, navigate]);

  const {
    toggleFavorite: baseToggleFavorite,
    toggleCurrent: baseToggleCurrent,
    handleAddToList,
    handleCreateList: createList,
    handleArtistClick,
    isFavoritePending,
    isCurrentPending,
  } = useAlbumActions(
    album,
    userId,
    isFavorite,
    isCurrent,
    setIsFavorite,
    setIsCurrent,
    () => null, // setUserReview - not used anymore
    setUserLists,
    async () => {}, // reloadReviews - not used anymore
    reloadLists,
    reloadUserLists
  );

  // Wrap toggle functions to also reload status users
  const toggleFavorite = async () => {
    await baseToggleFavorite();
    await reloadStatusUsers();
  };

  const toggleCurrent = async () => {
    await baseToggleCurrent();
    await reloadStatusUsers();
  };

  // UI state (dialogs)
  const [createListDialogOpen, setCreateListDialogOpen] = useState(false);

  const activeTab = searchParams.get("tab") || "details";
  const isLoading = isResolvingAid || isNavigating || loading || (activeTab === "details" && loadingDetails);
  const showLoader = useStableLoading(isLoading);

  // Extract colors from album art
  const albumColors = useAlbumColor(album?.artwork_url);

  // Set document title
  useDocumentTitle(album ? `${album.album_title} by ${album.artist_name}` : null);

  // Show loader only when stable loading says so, but KEEP showing album content during loading
  // to avoid flash. The loader overlays or replaces only if there's no album to show.
  if (isLoading && !album) {
    // No album to show yet - show loader (or empty placeholder during delay)
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!album) {
    return (
      <div className="py-8 text-center text-muted-foreground">Album not found</div>
    );
  }


  return (
    <div className={`pt-8 transition-opacity duration-150 ${isNavigating ? "opacity-60 pointer-events-none" : ""}`}>
      {/* Album header: 2 squares wide, centered */}
      <div className="flex justify-center">
        <div className="grid grid-cols-2 w-full max-w-[33.33%] min-w-[320px]">
          {/* Square 1: Album Art */}
          <div className="aspect-square bg-muted">
            {album.artwork_url ? (
              <img
                src={album.artwork_url}
                alt={`${album.album_title} by ${album.artist_name}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                No cover
              </div>
            )}
          </div>

          {/* Square 2: Title, Year, Artist - centered with album color background */}
          <div 
            className="aspect-square flex flex-col items-center justify-center text-center p-4 gap-1 transition-colors duration-300"
            style={{ backgroundColor: albumColors?.bgTint || 'hsl(var(--muted))' }}
          >
            <p 
              className="text-sm text-muted-foreground cursor-pointer transition-colors"
              style={{ 
                '--hover-color': albumColors?.hoverTint 
              } as React.CSSProperties}
              onMouseEnter={(e) => albumColors && (e.currentTarget.style.color = 'hsl(var(--foreground))')}
              onMouseLeave={(e) => albumColors && (e.currentTarget.style.color = '')}
              onClick={handleArtistClick}
            >
              {album.artist_name}
            </p>
            <h1 className="text-lg md:text-xl font-bold leading-tight">{album.album_title}</h1>
            <p className="text-sm text-muted-foreground">{album.year || "—"}</p>
          </div>
        </div>
      </div>

      {/* Action buttons - centered below */}
      {userId && (
        <div className="flex justify-center py-4">
          <TooltipProvider>
            <div className="flex gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    onClick={toggleCurrent}
                    disabled={isCurrentPending || isNavigating}
                    className={`h-8 rounded-md transition-colors duration-200 ${isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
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
                    onClick={toggleFavorite}
                    disabled={isFavoritePending || isNavigating}
                    className={`h-8 rounded-md transition-colors duration-200 ${isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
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
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-md" disabled={isNavigating}>
                        <ListPlus className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Add to list</p>
                  </TooltipContent>
                </Tooltip>
                <DropdownMenuContent align="end" className="w-56 rounded-md">
                  <DropdownMenuItem onClick={() => setCreateListDialogOpen(true)}>
                    New list
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {userLists.length === 0 ? (
                    <DropdownMenuItem disabled>
                      No lists yet
                    </DropdownMenuItem>
                  ) : (
                    userLists.map((list) => (
                      <DropdownMenuItem
                        key={list.id}
                        onClick={() => handleAddToList(list.id, list.containsAlbum)}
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
        </div>
      )}

      {/* Tracks section - full width of 2 columns, centered */}
      <div className="flex justify-center mt-6">
        <div className="w-full max-w-[33.33%] min-w-[320px]">
          {loadingDetails ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {albumDetails?.editorialNotes && (
                <div className="mb-6">
                  <EditorialNotes content={albumDetails.editorialNotes} />
                </div>
              )}
              <TrackList tracks={albumDetails?.tracks} hoverColor={albumColors?.hoverTint} />
            </>
          )}
        </div>
      </div>

      {/* Hidden data containers - keeping data available for relocation */}
      {/* Currents users: {currentUsers.length} */}
      {/* Favorites users: {favoriteUsers.length} */}
      {/* Lists: {lists.length} */}

      {/* Create List Dialog */}
      {userId && album && (
        <CreateListDialog
          userId={userId}
          albumId={album.id}
          open={createListDialogOpen}
          onOpenChange={setCreateListDialogOpen}
          navigateAfterCreate={false}
          onListCreated={async () => {
            await reloadUserLists();
            await reloadLists();
          }}
        />
      )}
    </div>
  );
};

export default Album;
