import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import ReviewForm from "@/components/ReviewForm";
import ListGrid from "@/components/ListGrid";
import ReviewGrid from "@/components/ReviewGrid";
import CreateListDialog from "@/components/CreateListDialog";
import { toast } from "sonner";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId } from "@/lib/album-utils";
import { Heart, PenLine, ListPlus, Headphones, Check, Star, Plus, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import { RatingDistribution } from "@/components/RatingDistribution";
import FullScreenLoader from "@/components/FullScreenLoader";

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
  }[];
}

interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
}

interface List {
  id: string;
  title: string;
  description: string | null;
  profiles: {
    username: string;
  };
  artwork_url?: string | null;
  album_count?: number;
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
 * - User actions (favorite, current, review, add to list)
 * - Reviews from all users
 * - Lists containing this album
 * - Album details from Apple Music (editorial notes, tracks)
 * 
 * Uses custom hooks:
 * - `useAlbum`: Manages album data, reviews, lists, and user relationship
 * - `useAlbumActions`: Handles user interactions (favorite, review, etc.)
 * 
 * @returns Album detail page component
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
    userReview,
    lists,
    userLists,
    albumDetails,
    loadingDetails,
    setIsFavorite,
    setIsCurrent,
    setUserReview,
    setUserLists,
    reloadReviews,
    reloadLists,
    reloadUserLists,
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
    toggleFavorite,
    toggleCurrent,
    handleReviewSubmit: submitReview,
    handleAddToList,
    handleCreateList: createList,
    handleArtistClick,
    handleDeleteReview: deleteReview,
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

  // UI state (dialogs, forms, etc.)
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [createListDialogOpen, setCreateListDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);
  const [showReviewDeleteConfirm, setShowReviewDeleteConfirm] = useState(false);
  const [isDeletingReview, setIsDeletingReview] = useState(false);

  // Wrapper for review submit that also closes the dialog
  const handleReviewSubmit = async (rating: number, body: string) => {
    await submitReview(rating, body);
    setReviewSheetOpen(false);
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
      <div>
        {/* Mobile: stacked, Desktop: side-by-side */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 mb-6">
          <div className="w-40 h-40 md:w-48 md:h-48 bg-muted flex-shrink-0 mx-auto md:mx-0">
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

          <div className="flex-1 space-y-2 text-center md:text-left">
            <p 
              className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
              onClick={handleArtistClick}
            >
              {album.artist_name}
            </p>
            <h1 className="text-xl md:text-2xl font-bold">{album.album_title}</h1>
            <p className="text-sm text-muted-foreground">{album.year || "—"}</p>
            {reviews.length > 0 && (
              <div className="pt-2 flex justify-center md:justify-start">
                <RatingDistribution reviews={reviews} />
              </div>
            )}
          </div>

          {userId && (
            <TooltipProvider>
              <div className="flex gap-2 justify-center md:justify-start mt-4 md:mt-0">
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
                    <p>{isCurrent ? "Remove from current" : "Add to current"}</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setReviewSheetOpen(true)}
                      disabled={isNavigating}
                      className="h-8 w-8 rounded-lg"
                    >
                      <PenLine className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{userReview ? "Edit review" : "Write review"}</p>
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
                      <Plus className="w-4 h-4 mr-2" />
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

        {/* Tabs for Reviews and Lists */}
        <div className="mt-12">
          <Tabs 
            value={activeTab}
            onValueChange={(value) => setSearchParams({ tab: value })}
          >
            <div className="flex justify-center">
              <TabsList>
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
                <TabsTrigger value="lists">Lists</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="details" className="mt-6">
              {albumDetails?.editorialNotes && albumDetails?.tracks && albumDetails.tracks.length > 0 ? (
                /* Side-by-side layout when both editorial and tracks exist */
                <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12">
                  {/* Editorial Notes */}
                  <div>
                    <p className="text-muted-foreground leading-relaxed text-sm" 
                       dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(albumDetails.editorialNotes, { ALLOWED_TAGS: ['p', 'strong', 'em', 'br', 'a', 'i', 'b'], ALLOWED_ATTR: ['href', 'target', 'rel'] }) }} 
                    />
                  </div>
                  
                  {/* Track Listing */}
                  <div className="space-y-1">
                    {albumDetails.tracks.map((track) => (
                      <div 
                        key={track.id} 
                        className="flex items-center justify-between py-2 border-b border-border last:border-b-0"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground text-sm w-6 text-right">
                            {track.trackNumber}
                          </span>
                          <span className="text-sm">{track.name}</span>
                        </div>
                        <span className="text-muted-foreground text-sm">
                          {formatDuration(track.durationMs)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Centered layout for tracks only or empty state */
                <div className="max-w-2xl mx-auto space-y-8">
                  {albumDetails?.editorialNotes && (
                    <div>
                      <p className="text-muted-foreground leading-relaxed text-sm" 
                         dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(albumDetails.editorialNotes, { ALLOWED_TAGS: ['p', 'strong', 'em', 'br', 'a', 'i', 'b'], ALLOWED_ATTR: ['href', 'target', 'rel'] }) }} 
                      />
                    </div>
                  )}
                  
                  {albumDetails?.tracks && albumDetails.tracks.length > 0 && (
                    <div className="space-y-1">
                      {albumDetails.tracks.map((track) => (
                        <div 
                          key={track.id} 
                          className="flex items-center justify-between py-2 border-b border-border last:border-b-0"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground text-sm w-6 text-right">
                              {track.trackNumber}
                            </span>
                            <span className="text-sm">{track.name}</span>
                          </div>
                          <span className="text-muted-foreground text-sm">
                            {formatDuration(track.durationMs)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {!albumDetails?.editorialNotes && (!albumDetails?.tracks || albumDetails.tracks.length === 0) && (
                    <p className="text-muted-foreground text-center py-8">No details available</p>
                  )}
                </div>
              )}
            </TabsContent>
            <TabsContent value="reviews" className="mt-6">
              <ReviewGrid
                reviews={reviews}
                variant="album"
                onReviewClick={(review) => {
                  if (userId && review.user_id === userId) {
                    setReviewSheetOpen(true);
                  } else {
                    setSelectedReview(review as Review);
                    setReviewDetailOpen(true);
                  }
                }}
                emptyMessage="No reviews yet"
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
        </div>
      </div>

      {/* Review Dialog */}
      <Dialog open={reviewSheetOpen} onOpenChange={(open) => {
        if (!open) {
          setShowReviewDeleteConfirm(false);
        }
        setReviewSheetOpen(open);
      }}>
        <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
          {showReviewDeleteConfirm ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete review</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete your review.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex-row justify-start">
                  <Button 
                  size="sm" 
                  onClick={async () => {
                    if (!userReview || !userId) return;
                    setIsDeletingReview(true);
                    try {
                      await deleteReview(userReview.id);
                      setReviewSheetOpen(false);
                    } catch (error) {
                      // Error already handled in hook
                    } finally {
                      setIsDeletingReview(false);
                      setShowReviewDeleteConfirm(false);
                    }
                  }}
                  disabled={isDeletingReview}
                >
                  {isDeletingReview ? "Deleting..." : "Delete"}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowReviewDeleteConfirm(false)}
                >
                  Cancel
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{userReview ? "Edit review" : "Write review"}</DialogTitle>
              </DialogHeader>
              <div className="mt-6">
                <ReviewForm
                  initialRating={userReview?.rating}
                  initialBody={userReview?.body || ""}
                  onSubmit={handleReviewSubmit}
                  onCancel={() => setReviewSheetOpen(false)}
                  onDelete={userReview ? () => setShowReviewDeleteConfirm(true) : undefined}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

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

      {/* Review Detail Sheet */}
      {selectedReview && album && (
        <ReviewDetailSheet
          open={reviewDetailOpen}
          onOpenChange={setReviewDetailOpen}
          review={selectedReview}
          album={album}
          user={{ 
            id: selectedReview.user_id,
            username: selectedReview.profiles.username,
            avatar_url: selectedReview.profiles.avatar_url
          }}
          hideAlbumInfo
        />
      )}
    </div>
  );
};

export default Album;
