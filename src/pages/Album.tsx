import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import ReviewForm from "@/components/ReviewForm";
import ListGrid from "@/components/ListGrid";
import ReviewGrid from "@/components/ReviewGrid";
import { toast } from "sonner";
import { searchArtists, getAlbumDetails } from "@/lib/apple-music";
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

const Album = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [userLists, setUserLists] = useState<{ id: string; title: string; containsAlbum: boolean }[]>([]);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [createListDialogOpen, setCreateListDialogOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [creatingList, setCreatingList] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);
  const [albumDetails, setAlbumDetails] = useState<AlbumDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showReviewDeleteConfirm, setShowReviewDeleteConfirm] = useState(false);
  const [isDeletingReview, setIsDeletingReview] = useState(false);

  useEffect(() => {
    loadAlbum();
  }, [id]);

  useEffect(() => {
    if (album?.id) {
      checkAuthAndStatuses();
      loadReviews();
      loadLists();
    }
  }, [album?.id]);

  useEffect(() => {
    if (album?.apple_music_id) {
      loadAlbumDetails(album.apple_music_id);
    }
  }, [album?.apple_music_id]);

  const loadAlbumDetails = async (appleId: string) => {
    setLoadingDetails(true);
    try {
      const details = await getAlbumDetails(appleId);
      if (details) {
        setAlbumDetails({
          editorialNotes: details.editorialNotes,
          tracks: details.tracks,
        });
      }
    } catch (error) {
      console.error("Error loading album details:", error);
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (userId && album?.id) {
      loadUserLists();
    }
  }, [userId, album?.id]);

  const loadUserLists = async () => {
    if (!userId || !album?.id) return;

    const { data } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
      // Check which lists already contain this album
      const listsWithStatus = await Promise.all(
        data.map(async (list) => {
          const { data: listItems } = await supabase
            .from("list_items")
            .select("id")
            .eq("list_id", list.id)
            .eq("album_id", album.id)
            .maybeSingle();

          return {
            ...list,
            containsAlbum: !!listItems,
          };
        })
      );
      setUserLists(listsWithStatus);
    }
  };

  const loadAlbum = async () => {
    try {
      const { data, error } = await supabase
        .from("albums")
        .select("*")
        .eq("slug", id)
        .maybeSingle();

      if (error) throw error;
      setAlbum(data);
    } catch (error) {
      console.error("Error loading album:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkAuthAndStatuses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !album?.id) return;

    setUserId(user.id);

    // Check favorite status
    const { data: favoriteData } = await supabase
      .from("statuses")
      .select("*")
      .eq("user_id", user.id)
      .eq("album_id", album.id)
      .eq("type", "favorite")
      .maybeSingle();

    setIsFavorite(!!favoriteData);

    // Check current status
    const { data: currentData } = await supabase
      .from("statuses")
      .select("*")
      .eq("user_id", user.id)
      .eq("album_id", album.id)
      .eq("type", "current")
      .maybeSingle();

    setIsCurrent(!!currentData);

    // Load user's review
    const { data: reviewData } = await supabase
      .from("reviews")
      .select("*, profiles(username, avatar_url)")
      .eq("user_id", user.id)
      .eq("album_id", album.id)
      .maybeSingle();

    if (reviewData) {
      setUserReview(reviewData as Review);
    }
  };

  const loadReviews = async () => {
    if (!album?.id) return;

    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*, profiles(username, avatar_url)")
      .eq("album_id", album.id)
      .order("created_at", { ascending: false });

    if (reviewsData) {
      setReviews(reviewsData as Review[]);
    }
  };

  const loadLists = async () => {
    if (!album?.id) return;

    const { data: listItemsData } = await supabase
      .from("list_items")
      .select("lists(id, title, description, user_id, profiles(username))")
      .eq("album_id", album.id);

    if (listItemsData) {
      const listsWithDetails = await Promise.all(
        listItemsData
          .map((item: any) => item.lists)
          .filter(Boolean)
          .map(async (list: any) => {
            const { data: firstItem } = await supabase
              .from("list_items")
              .select("albums(artwork_url)")
              .eq("list_id", list.id)
              .limit(1)
              .single();

            const { count } = await supabase
              .from("list_items")
              .select("*", { count: "exact", head: true })
              .eq("list_id", list.id);

            return {
              ...list,
              artwork_url: firstItem?.albums?.artwork_url || null,
              album_count: count || 0,
            };
          })
      );
      setLists(listsWithDetails);
    }
  };

  const toggleFavorite = async () => {
    if (!userId || !album?.id) return;

    try {
      if (isFavorite) {
        // Remove favorite
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast.success("Removed from favorites");
      } else {
        // Add favorite
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: album.id,
            type: "favorite",
          });

        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: album.id,
        });
        
        setIsFavorite(true);
        toast.success("Added to favorites");
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Could not update");
    }
  };

  const toggleCurrent = async () => {
    if (!userId || !album?.id) return;

    try {
      if (isCurrent) {
        // Remove current
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast.success("Removed from current");
      } else {
        // Add current
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: album.id,
            type: "current",
          });

        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: album.id,
        });
        
        setIsCurrent(true);
        toast.success("Added to current");
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Could not update");
    }
  };

  const handleReviewSubmit = async (rating: number, body: string) => {
    if (!userId || !album?.id) return;

    try {
      const { data, error } = await supabase
        .from("reviews")
        .upsert({
          user_id: userId,
          album_id: album.id,
          rating,
          body: body || null,
        }, {
          onConflict: "user_id,album_id",
        })
        .select("*, profiles(username, avatar_url)")
        .single();

      if (error) throw error;

      // Log activity
      await supabase.from("activities").insert({
        user_id: userId,
        type: "review",
        album_id: album.id,
      });

      toast.success("Review saved");
      
      // Update user review
      setUserReview(data as Review);
      
      // Reload all reviews
      loadReviews();
      
      // Close sheet and switch to reviews tab
      setReviewSheetOpen(false);
      setSearchParams({ tab: "reviews" });
    } catch (error) {
      console.error("Error saving review:", error);
      toast.error("Failed to save review");
    }
  };

  const handleArtistClick = async () => {
    if (!album) return;
    
    try {
      // First, check if artist already exists by name (fast local lookup)
      const { data: existing } = await supabase
        .from("artists")
        .select("slug")
        .ilike("name", album.artist_name)
        .maybeSingle();

      if (existing) {
        navigate(`/artist/${existing.slug}`);
        return;
      }

      // Only call API if artist doesn't exist locally
      const artists = await searchArtists(album.artist_name);
      if (artists.length === 0) {
        toast.error("Artist not found");
        return;
      }

      const artistId = artists[0].artistId;
      const artistName = artists[0].name;

      // Generate slug and insert new artist
      const { data: slug } = await supabase.rpc('generate_artist_slug', {
        artist_name: artistName
      });

      const { data, error } = await supabase
        .from("artists")
        .insert({
          apple_music_id: artistId,
          name: artistName,
          slug: slug || '',
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        navigate(`/artist/${data.slug}`);
      }
    } catch (error) {
      console.error("Error navigating to artist:", error);
      toast.error("Could not load artist");
    }
  };

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!album) {
    return (
      <div className="py-8 text-center text-muted-foreground">Album not found</div>
    );
  }

  const handleAddToList = async (listId: string) => {
    if (!userId || !album?.id) return;

    try {
      // Get the max position in the list
      const { data: maxPosData } = await supabase
        .from("list_items")
        .select("position")
        .eq("list_id", listId)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      const nextPosition = maxPosData ? maxPosData.position + 1 : 0;

      const { error } = await supabase.from("list_items").insert({
        list_id: listId,
        album_id: album.id,
        position: nextPosition,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("Album already in list");
        } else {
          throw error;
        }
      } else {
        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: album.id,
          list_id: listId,
        });

        toast.success("Added to list");
        loadLists(); // Refresh the lists tab
        loadUserLists(); // Refresh the menu to show checkmarks
      }
    } catch (error) {
      console.error("Error adding to list:", error);
      toast.error("Failed to add to list");
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newListTitle.trim()) return;

    setCreatingList(true);
    try {
      const { error } = await supabase.from("lists").insert({
        user_id: userId,
        title: newListTitle.trim(),
      });

      if (error) throw error;

      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_create",
      });

      toast.success("List created");
      setNewListTitle("");
      setCreateListDialogOpen(false);
      loadUserLists();
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    } finally {
      setCreatingList(false);
    }
  };

  return (
    <div className="p-4 md:p-8">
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
                      className={`h-8 rounded-lg transition-all duration-200 ${isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8"}`}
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
                      className={`h-8 rounded-lg transition-all duration-200 ${isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8"}`}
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
                        <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg">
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
                          onClick={() => handleAddToList(list.id)}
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
            value={searchParams.get("tab") || "details"}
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
              {loadingDetails ? (
                <div className="py-8 text-center text-muted-foreground">Loading...</div>
              ) : albumDetails?.editorialNotes && albumDetails?.tracks && albumDetails.tracks.length > 0 ? (
                /* Side-by-side layout when both editorial and tracks exist */
                <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12">
                  {/* Editorial Notes */}
                  <div>
                    <p className="text-muted-foreground leading-relaxed text-sm" 
                       dangerouslySetInnerHTML={{ __html: albumDetails.editorialNotes }} 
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
                         dangerouslySetInnerHTML={{ __html: albumDetails.editorialNotes }} 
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
                    <p className="text-muted-foreground text-center">No details available</p>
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
                onListClick={(listId) => navigate(`/list/${listId}`)}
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
                      await supabase
                        .from("reviews")
                        .delete()
                        .eq("id", userReview.id);
                      toast.success("Review deleted");
                      setUserReview(null);
                      loadReviews();
                      setReviewSheetOpen(false);
                    } catch (error) {
                      console.error("Error deleting review:", error);
                      toast.error("Failed to delete review");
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
      <Dialog open={createListDialogOpen} onOpenChange={setCreateListDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New list</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateList} className="space-y-4">
            <div>
              <Label htmlFor="list-title">Name</Label>
              <Input
                id="list-title"
                value={newListTitle}
                onChange={(e) => setNewListTitle(e.target.value)}
                placeholder="My favorite albums"
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={creatingList || !newListTitle.trim()}>
                {creatingList ? "Saving..." : "Save"}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setCreateListDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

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
