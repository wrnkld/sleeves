import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import ListGrid from "@/components/ListGrid";
import PeopleGrid from "@/components/PeopleGrid";
import QuickRating from "@/components/QuickRating";
import CreateListDialog from "@/components/CreateListDialog";
import { toast } from "sonner";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId } from "@/lib/album-utils";
import { supabase } from "@/integrations/supabase/client";
import { Heart, ListPlus, Headphones, Check, Plus, Play, Pause } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RatingDistribution } from "@/components/RatingDistribution";
import FullScreenLoader from "@/components/FullScreenLoader";
import EditorialNotes from "@/components/EditorialNotes";
import { Badge } from "@/components/ui/badge";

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
    quickRatings,
    userQuickRating,
    userProfile,
    setIsFavorite,
    setIsCurrent,
    setUserLists,
    setUserQuickRating,
    reloadLists,
    reloadUserLists,
    reloadStatusUsers,
    reloadQuickRatings,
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

  // Audio preview playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  const handleTrackPlay = (track: { id: string; previewUrl: string | null }) => {
    if (!track.previewUrl) return;

    // If clicking the same track, toggle pause/play
    if (playingTrackId === track.id) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingTrackId(null);
      setPlaybackProgress(0);
      return;
    }

    // Stop any currently playing track
    if (audioRef.current) {
      audioRef.current.pause();
    }

    // Play new track
    const audio = new Audio(track.previewUrl);
    audio.volume = 0.5;
    audio.play().catch(() => {});
    audio.onended = () => {
      setPlayingTrackId(null);
      setPlaybackProgress(0);
    };
    audio.ontimeupdate = () => {
      if (audio.duration) {
        setPlaybackProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    audioRef.current = audio;
    setPlayingTrackId(track.id);
    setPlaybackProgress(0);
  };

  // Cleanup audio on unmount or navigation
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [id]);

  // Quick rating handlers
  const handleQuickRatingSubmit = async (rating: number) => {
    if (!userId || !album?.id) return;

    try {
      const { error } = await supabase
        .from("quick_ratings")
        .upsert({
          user_id: userId,
          album_id: album.id,
          rating,
        }, {
          onConflict: "user_id,album_id",
        });

      if (error) throw error;

      toast.success("Rating saved");
      await reloadQuickRatings();
    } catch (error) {
      console.error("Error saving quick rating:", error);
      toast.error("Failed to save rating");
    }
  };

  const handleQuickRatingDelete = async () => {
    if (!userId || !userQuickRating) return;

    try {
      const { error } = await supabase
        .from("quick_ratings")
        .delete()
        .eq("id", userQuickRating.id);

      if (error) throw error;

      toast.success("Rating deleted");
      setUserQuickRating(null);
      await reloadQuickRatings();
    } catch (error) {
      console.error("Error deleting quick rating:", error);
      toast.error("Failed to delete rating");
    }
  };

  const activeTab = searchParams.get("tab") || "details";
  const isLoading = isResolvingAid || isNavigating || loading || (activeTab === "details" && loadingDetails);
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
    <div className={`p-4 md:p-8 transition-opacity duration-150 ${isNavigating ? "opacity-60 pointer-events-none" : ""}`}>
      <div className="mb-6">
        {/* Mobile: stacked centered layout, Desktop: side-by-side with justify-between */}
        <div className="flex flex-col items-center text-center md:flex-row md:items-start md:text-left md:justify-between mb-4">
          <div className="flex flex-col items-center md:flex-row md:items-start gap-4">
            <div className="w-40 h-40 md:w-48 md:h-48 bg-muted flex-shrink-0">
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

            <div className="space-y-2">
              <p 
                className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={handleArtistClick}
              >
                {album.artist_name}
              </p>
              <h1 className="text-xl md:text-2xl font-bold">{album.album_title}</h1>
              <p className="text-sm text-muted-foreground">{album.year || "—"}</p>
            </div>
          </div>

          {/* Action buttons - centered on mobile, right-aligned on desktop */}
          <div className="mt-4 md:mt-0">
            {userId && (
              <TooltipProvider>
                <div className="flex gap-2 justify-center">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      onClick={toggleCurrent}
                      disabled={isCurrentPending || isNavigating}
                      className={`h-8 rounded-lg transition-colors duration-200 ${isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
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
                      className={`h-8 rounded-lg transition-colors duration-200 ${isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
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
                        <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" disabled={isNavigating}>
                          <ListPlus className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Add to list</p>
                    </TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="end" className="w-56 rounded-lg">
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
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs 
        value={activeTab}
        onValueChange={(value) => setSearchParams({ tab: value })}
        className="mt-6"
      >
        <div className="flex justify-center">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="currents">Currents</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="details" className="mt-6">
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-start">
            {/* Left: Editorial Notes + Ratings */}
            <div className="space-y-8">
              {albumDetails?.editorialNotes && (
                <div className="space-y-4">
                  <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                    Review
                  </Badge>
                  <EditorialNotes content={albumDetails.editorialNotes} />
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                    Ratings{quickRatings.length > 0 && ` ${(quickRatings.reduce((sum, r) => sum + r.rating, 0) / quickRatings.length).toFixed(1)}`}
                  </Badge>
                  {quickRatings.length > 0 && (
                    <RatingDistribution ratings={quickRatings} variant="tiny" />
                  )}
                </div>
                <QuickRating
                  quickRatings={quickRatings}
                  userQuickRating={userQuickRating}
                  userId={userId}
                  userProfile={userProfile}
                  onSubmit={handleQuickRatingSubmit}
                  onDelete={handleQuickRatingDelete}
                />
              </div>
            </div>
            
            {/* Right: Track Listing */}
            <div className="space-y-4">
              <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                Tracks
              </Badge>
              <div className="space-y-0">
                {albumDetails?.tracks && albumDetails.tracks.length > 0 ? (
                  albumDetails.tracks.map((track) => {
                    const isPlaying = playingTrackId === track.id;
                    const hasPreview = !!track.previewUrl;
                    
                    return (
                      <div 
                        key={track.id} 
                        onClick={() => hasPreview && handleTrackPlay(track)}
                        className={`group relative flex items-center gap-3 py-2 px-3 transition-colors duration-300 ease-in-out ${
                          hasPreview ? "cursor-pointer hover:bg-accent/50" : ""
                        } ${isPlaying ? "bg-accent/30" : ""}`}
                      >
                        {/* Border/progress bar */}
                        <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />
                        {isPlaying && (
                          <div 
                            className="absolute bottom-0 left-0 h-px transition-all duration-100"
                            style={{ 
                              width: `${playbackProgress}%`,
                              background: 'linear-gradient(to right, hsl(199 89% 48%), hsl(160 84% 39%), hsl(38 92% 50%), hsl(355 78% 56%))'
                            }}
                          />
                        )}
                        
                        <span className="text-muted-foreground text-sm w-5 shrink-0 flex items-center justify-center">
                          {hasPreview ? (
                            <>
                              <span className={`${isPlaying ? "hidden" : "group-hover:hidden"}`}>
                                {track.trackNumber}
                              </span>
                              <span className={`${isPlaying ? "block" : "hidden group-hover:block"}`}>
                                {isPlaying ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5" />
                                )}
                              </span>
                            </>
                          ) : (
                            track.trackNumber
                          )}
                        </span>
                        <span className="text-sm flex-1 min-w-0">{track.name}</span>
                        <span className="text-muted-foreground text-sm shrink-0">
                          {formatDuration(track.durationMs)}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-muted-foreground py-4">No tracks available</p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="favorites" className="mt-6">
          <PeopleGrid
            people={favoriteUsers}
            emptyMessage="No favorites yet"
            currentUserId={userId}
          />
        </TabsContent>
        <TabsContent value="currents" className="mt-6">
          <PeopleGrid
            people={currentUsers}
            emptyMessage="No currents yet"
            currentUserId={userId}
          />
        </TabsContent>
        <TabsContent value="lists" className="mt-6">
          <ListGrid
            lists={lists}
            showOwner
            onListClick={(listId, e) => navigate(`/list/${listId}`)}
            emptyMessage="No lists yet"
          />
        </TabsContent>
      </Tabs>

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
