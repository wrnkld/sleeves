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
      {/* ===== FULL-SCREEN HERO ===== */}
      <div className="relative -mx-6 lg:-mx-12 -mt-6 min-h-[85vh] flex items-end overflow-hidden">
        {/* Background artwork — blurred & scaled */}
        {album.artwork_url && (
          <div
            className="absolute inset-0 bg-cover bg-center scale-110 blur-2xl opacity-40 dark:opacity-30"
            style={{ backgroundImage: `url(${album.artwork_url})` }}
          />
        )}
        {/* Dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />

        {/* Hero content */}
        <div className="relative z-10 w-full px-6 lg:px-12 pb-12 pt-24">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-end gap-8 md:gap-16">
            {/* Huge artwork */}
            <div className="w-64 sm:w-72 md:w-80 lg:w-96 flex-shrink-0 mx-auto md:mx-0">
              <div className="aspect-square w-full shadow-2xl shadow-foreground/10 dark:shadow-black/40">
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

            {/* Giant typography */}
            <div className="flex-1 text-center md:text-left space-y-4 pb-2">
              <button
                onClick={handleArtistClick}
                className="text-sm md:text-base tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors"
              >
                {album.artist_name}
              </button>
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05]">
                {album.album_title}
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground font-light">
                {album.year || "—"}
                {albumDetails?.recordLabel && (
                  <span className="ml-3 text-muted-foreground/60">· {albumDetails.recordLabel}</span>
                )}
              </p>

              {/* Actions */}
              {userId && (
                <div className="pt-4">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="lg" className="gap-2 text-base" disabled={isNavigating}>
                        <ListPlus className="w-5 h-5" />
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
          </div>

          {/* Scroll hint */}
          <div className="flex justify-center mt-10 animate-bounce">
            <ChevronDown className="w-6 h-6 text-muted-foreground/50" />
          </div>
        </div>
      </div>

      {/* ===== BELOW THE FOLD ===== */}
      <div className="max-w-6xl mx-auto mt-16">
        {/* Editorial notes - full width */}
        {!loadingDetails && albumDetails?.editorialNotes && (
          <div className="mb-12 max-w-2xl">
            <EditorialNotes content={albumDetails.editorialNotes} />
          </div>
        )}

        {/* Two-column: Tracks + Activity */}
        <div className="grid md:grid-cols-2 gap-8 md:gap-16">
          <div>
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

          <div>
            <h2 className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-4">Activity</h2>
            <AlbumActivityFeed
              currentUsers={currentUsers}
              favoriteUsers={favoriteUsers}
              lists={lists}
              currentUserId={userId}
            />
          </div>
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
