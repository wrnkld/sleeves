import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId } from "@/lib/album-utils";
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
import AlbumActivityFeed from "@/components/AlbumActivityFeed";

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

const TrackList = ({ tracks, loading }: { tracks?: AlbumDetails["tracks"]; loading?: boolean }) => {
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
          className="relative flex items-center gap-3 py-2 px-3"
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
 * - Two-column layout: tracks + editorial on left, activity feed on right
 */
const Album = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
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
    handleCreateList,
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

  const isLoading = isResolvingAid || isNavigating || loading;
  const showLoader = useStableLoading(isLoading);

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
    <div className={`transition-opacity duration-150 ${isNavigating ? "opacity-60 pointer-events-none" : ""}`}>
      {/* Header section with album info and actions */}
      <div className="flex flex-col md:flex-row gap-6 md:gap-8 mb-8">
        {/* Album artwork */}
        <div className="w-48 h-48 md:w-56 md:h-56 bg-muted flex-shrink-0 mx-auto md:mx-0">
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

        {/* Album info and actions */}
        <div className="flex-1 flex flex-col text-center md:text-left">
          <div className="space-y-1">
            <p 
              className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
              onClick={handleArtistClick}
            >
              {album.artist_name}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold">{album.album_title}</h1>
            <p className="text-sm text-muted-foreground">{album.year || "—"}</p>
          </div>

          {/* Action buttons */}
          {userId && (
            <div className="mt-6">
              <TooltipProvider>
                <div className="flex gap-2 justify-center md:justify-start">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        onClick={toggleCurrent}
                        disabled={isCurrentPending || isNavigating}
                        className={`h-9 transition-colors ${isCurrent ? "bg-accent text-primary px-3 gap-1.5" : "w-9 bg-transparent"}`}
                      >
                        <Headphones className="w-4 h-4 flex-shrink-0" />
                        {isCurrent && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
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
                        className={`h-9 transition-colors ${isFavorite ? "bg-accent text-primary px-3 gap-1.5" : "w-9 bg-transparent"}`}
                      >
                        <Heart className="w-4 h-4 flex-shrink-0" />
                        {isFavorite && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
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
                          <Button variant="outline" size="icon" className="h-9 w-9" disabled={isNavigating}>
                            <ListPlus className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Add to list</p>
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="start" className="w-56">
                      {userLists.map((list) => (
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
                      ))}
                      {userLists.length > 0 && <DropdownMenuSeparator />}
                      <div className="px-2 py-1.5">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const form = e.target as HTMLFormElement;
                            const input = form.elements.namedItem("newListTitle") as HTMLInputElement;
                            const title = input.value.trim();
                            if (title) {
                              handleCreateList(title);
                              input.value = "";
                            }
                          }}
                          className="flex gap-1.5"
                        >
                          <Input
                            name="newListTitle"
                            placeholder="New list name..."
                            className="h-8 text-sm"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <Button type="submit" size="sm" className="h-8 px-2">
                            Add
                          </Button>
                        </form>
                      </div>
                      {userLists.map((list) => (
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
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TooltipProvider>
            </div>
          )}
        </div>
      </div>

      {/* Two-column layout: Details (tracks/editorial) + Activity feed */}
      <div className="grid md:grid-cols-2 gap-8 md:gap-12">
        {/* Left column: Editorial notes + Tracks */}
        <div className="space-y-6">
          {loadingDetails ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {albumDetails?.editorialNotes && (
                <EditorialNotes content={albumDetails.editorialNotes} />
              )}
              <div>
                <h2 className="text-sm font-medium text-muted-foreground mb-3">Tracks</h2>
                <TrackList tracks={albumDetails?.tracks} />
              </div>
            </>
          )}
        </div>

        {/* Right column: Activity feed */}
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Activity</h2>
          <AlbumActivityFeed
            currentUsers={currentUsers}
            favoriteUsers={favoriteUsers}
            lists={lists}
            currentUserId={userId}
          />
        </div>
      </div>
    </div>
  );
};

export default Album;
