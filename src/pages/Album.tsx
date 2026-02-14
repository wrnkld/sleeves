import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId, resolveAlbumBySlug } from "@/lib/album-utils";

import { Heart, ListPlus, Headphones, Check, Loader2, ChevronDown } from "lucide-react";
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
          className="relative flex items-center gap-3 py-2.5 px-3"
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
 * Cinematic album detail page.
 * Full-viewport hero with massive artwork and overlaid typography.
 * Tracks and activity revealed below the fold.
 */
const Album = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const appleId = searchParams.get("aid");

  const albumExistsRef = useRef(false);
  const [albumReloadToken, setAlbumReloadToken] = useState(0);
  const [isResolvingAid, setIsResolvingAid] = useState(false);
  const [isResolvingSlug, setIsResolvingSlug] = useState(false);
  const [slugResolveFailed, setSlugResolveFailed] = useState(false);
  const [newListDialogOpen, setNewListDialogOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");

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
        if (slug && slug !== id) {
          navigate(`/album/${slug}`, { replace: true });
          return;
        }
        if (!albumExistsRef.current) {
          setAlbumReloadToken((t) => t + 1);
        }
      } catch {
        // fall back
      } finally {
        if (!cancelled) setIsResolvingAid(false);
      }
    })();

    return () => { cancelled = true; };
  }, [id, appleId, navigate]);

  useEffect(() => {
    if (!id || appleId || loading || album || isResolvingAid || slugResolveFailed) return;

    let cancelled = false;
    setIsResolvingSlug(true);

    (async () => {
      try {
        const resolvedSlug = await resolveAlbumBySlug(id);
        if (cancelled) return;
        if (resolvedSlug && resolvedSlug !== id) {
          navigate(`/album/${resolvedSlug}`, { replace: true });
        } else if (resolvedSlug) {
          setAlbumReloadToken((t) => t + 1);
        } else {
          setSlugResolveFailed(true);
        }
      } catch {
        if (!cancelled) setSlugResolveFailed(true);
      } finally {
        if (!cancelled) setIsResolvingSlug(false);
      }
    })();

    return () => { cancelled = true; };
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
    album, userId, isFavorite, isCurrent,
    setIsFavorite, setIsCurrent, setUserReview, setUserLists,
    reloadReviews, reloadLists, reloadUserLists
  );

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

  useDocumentTitle(album ? `${album.album_title} by ${album.artist_name}` : null);

  if (isLoading && !album) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!album) {
    return (
      <div className="py-8 text-center text-muted-foreground">Album not found</div>
    );
  }

  return (
    <div className={`transition-opacity duration-150 ${isNavigating ? "opacity-60 pointer-events-none" : ""}`}>
      {/* ===== FULL-WIDTH TWO-COLUMN HERO ===== */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-8 md:gap-12 lg:gap-16 items-start">
        {/* LEFT: Title + actions + tracks */}
        <div className="min-w-0">
          <button
            onClick={handleArtistClick}
            className="text-sm tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors"
          >
            {album.artist_name}
          </button>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mt-2">
            {album.album_title}
          </h1>
          <p className="text-base md:text-lg text-muted-foreground mt-3">
            {album.year || "—"}
            {albumDetails?.recordLabel && (
              <span className="ml-3 text-muted-foreground/60">· {albumDetails.recordLabel}</span>
            )}
          </p>

          {/* Actions */}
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

          {/* Editorial notes */}
          {!loadingDetails && albumDetails?.editorialNotes && (
            <div className="mt-10 max-w-xl">
              <EditorialNotes content={albumDetails.editorialNotes} />
            </div>
          )}

          {/* Tracks */}
          <div className="mt-10">
            {loadingDetails ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div>
                <h2 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-4">Tracks</h2>
                <TrackList tracks={albumDetails?.tracks} />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Big artwork, sticky */}
        <div className="md:sticky md:top-24 w-full max-w-[280px] sm:max-w-xs md:max-w-sm lg:max-w-md mx-auto md:mx-0 order-first md:order-last">
          <div className="aspect-square w-full shadow-2xl shadow-foreground/5 dark:shadow-black/30">
            {album.artwork_url ? (
              <img
                src={album.artwork_url}
                alt={`${album.album_title} by ${album.artist_name}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-tile-surface flex items-center justify-center text-muted-foreground">
                No cover
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Activity section — full width below */}
      <div className="mt-16 max-w-xl">
        <h2 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-4">Activity</h2>
        <AlbumActivityFeed
          currentUsers={currentUsers}
          favoriteUsers={favoriteUsers}
          lists={lists}
          currentUserId={userId}
        />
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
