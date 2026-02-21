import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId, resolveAlbumBySlug } from "@/lib/album-utils";

import { Heart, ListPlus, Headphones, Check, Loader2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import FullScreenLoader from "@/components/FullScreenLoader";
import EditorialNotes from "@/components/EditorialNotes";
import AlbumActivityFeed from "@/components/AlbumActivityFeed";

interface AlbumDetails {
  editorialNotes?: string;
  recordLabel?: string | null;
  appleMusicUrl?: string | null;
  contentRating?: string | null;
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
  const [isResolvingSlug, setIsResolvingSlug] = useState(false);
  const [slugResolveFailed, setSlugResolveFailed] = useState(false);
  const [newListDialogOpen, setNewListDialogOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");

  // Use custom hooks for data and actions
  const {
    album,
    loading,
    isNavigating,
    isFavorite,
    isCurrent,
    userId,
    reviews,
    userReview,
    lists,
    userLists,
    albumDetails,
    loadingDetails,
    currentUsers,
    favoriteUsers,
    setIsFavorite,
    setIsCurrent,
    setUserReview,
    setUserLists,
    reloadReviews,
    reloadLists,
    reloadUserLists,
    reloadStatusUsers,
  } = useAlbum(id, albumReloadToken);

  useEffect(() => {
    albumExistsRef.current = !!album;
  }, [album]);

  // Reset slug resolve state when route changes
  useEffect(() => {
    setSlugResolveFailed(false);
  }, [id]);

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

  // Fallback: when album not found by slug and no ?aid= param, try to resolve
  // by searching Apple Music using the slug as a search query.
  useEffect(() => {
    if (!id || appleId || loading || album || isResolvingAid || slugResolveFailed) return;

    let cancelled = false;
    setIsResolvingSlug(true);

    (async () => {
      try {
        const resolvedSlug = await resolveAlbumBySlug(id);

        if (cancelled) return;

        if (resolvedSlug && resolvedSlug !== id) {
          // Slug differs (e.g. collision suffix), redirect
          navigate(`/album/${resolvedSlug}`, { replace: true });
        } else if (resolvedSlug) {
          // Same slug, just reload the data
          setAlbumReloadToken((t) => t + 1);
        } else {
          // No match found
          setSlugResolveFailed(true);
        }
      } catch {
        if (!cancelled) setSlugResolveFailed(true);
      } finally {
        if (!cancelled) setIsResolvingSlug(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, appleId, loading, album, isResolvingAid, slugResolveFailed, navigate]);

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
    setUserReview,
    setUserLists,
    reloadReviews,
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

  const handleCreateNewList = async () => {
    const title = newListTitle.trim();
    if (title) {
      await handleCreateList(title);
      setNewListTitle("");
      setNewListDialogOpen(false);
    }
  };


  const isLoading = isResolvingAid || isResolvingSlug || isNavigating || loading;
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
      {/* Full-width artwork block */}
      <div className="w-full bg-tile-surface flex items-center justify-center p-10 sm:p-16 md:p-20 lg:p-24">
        <div className="w-full max-w-lg shadow-xl shadow-black/15 dark:shadow-black/35">
          {album.artwork_url ? (
            <img
              src={album.artwork_url}
              alt={`${album.album_title} by ${album.artist_name}`}
              className="w-full aspect-square object-cover"
            />
          ) : (
            <div className="w-full aspect-square bg-background flex items-center justify-center text-muted-foreground">
              No cover
            </div>
          )}
        </div>
      </div>

      {/* Metadata block — big, bold, stacked */}
      <div className="px-6 lg:px-12 py-10 md:py-14 border-b border-border">
        <p
          className="text-xs tracking-widest uppercase text-muted-foreground cursor-pointer hover:text-foreground transition-colors mb-3"
          onClick={handleArtistClick}
        >
          {album.artist_name}
        </p>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-3">
          {album.album_title}
        </h1>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{album.year || "—"}</span>
          {albumDetails?.recordLabel && (
            <>
              <span>·</span>
              <span>{albumDetails.recordLabel}</span>
            </>
          )}
        </div>

        {/* Action button */}
        {userId && (
          <div className="mt-6">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2" disabled={isNavigating}>
                  <ListPlus className="w-4 h-4" />
                  Add to...
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuItem
                  onClick={toggleCurrent}
                  disabled={isCurrentPending}
                  className="flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Headphones className="w-4 h-4" />
                    Currents
                  </span>
                  {isCurrent && <Check className="w-4 h-4 text-muted-foreground" />}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={toggleFavorite}
                  disabled={isFavoritePending}
                  className="flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    Favorites
                  </span>
                  {isFavorite && <Check className="w-4 h-4 text-muted-foreground" />}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setNewListDialogOpen(true)}>
                  New list...
                </DropdownMenuItem>
                {userLists.length > 0 && <DropdownMenuSeparator />}
                {userLists.map((list) => (
                  <DropdownMenuItem
                    key={list.id}
                    onClick={() => handleAddToList(list.id, list.containsAlbum)}
                    className="flex items-center justify-between"
                  >
                    <span>{list.title}</span>
                    {list.containsAlbum && <Check className="w-4 h-4 text-muted-foreground" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {/* Editorial notes — full width */}
      {!loadingDetails && albumDetails?.editorialNotes && (
        <div className="px-6 lg:px-12 py-10 md:py-14 border-b border-border">
          <EditorialNotes content={albumDetails.editorialNotes} />
        </div>
      )}

      {/* Two-column: Tracks + Activity */}
      <div className="grid md:grid-cols-2 border-b border-border">
        {/* Tracks */}
        <div className="px-6 lg:px-12 py-10 md:py-14 md:border-r border-border">
          {loadingDetails ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div>
              <h2 className="text-xs tracking-widest uppercase text-muted-foreground mb-4">Tracks</h2>
              <TrackList tracks={albumDetails?.tracks} />
            </div>
          )}
        </div>

        {/* Activity */}
        <div className="px-6 lg:px-12 py-10 md:py-14 border-t md:border-t-0 border-border">
          <h2 className="text-xs tracking-widest uppercase text-muted-foreground mb-4">Activity</h2>
          <AlbumActivityFeed
            currentUsers={currentUsers}
            favoriteUsers={favoriteUsers}
            lists={lists}
            currentUserId={userId}
          />
        </div>
      </div>
      {/* New List Dialog */}
      <Dialog open={newListDialogOpen} onOpenChange={setNewListDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New list</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="List name"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateNewList();
                }
              }}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button size="sm" onClick={handleCreateNewList} disabled={!newListTitle.trim()}>
              Create
            </Button>
            <Button size="sm" variant="outline" onClick={() => setNewListDialogOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Album;
