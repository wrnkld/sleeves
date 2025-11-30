import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import ReviewForm from "@/components/ReviewForm";
import ReviewList from "@/components/ReviewList";
import { toast as sonnerToast } from "sonner";
import { searchArtists } from "@/lib/apple-music";
import { Heart, Headphones, Check, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CreateListDialog from "@/components/CreateListDialog";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  profiles: {
    username: string;
  };
}

interface List {
  id: string;
  title: string;
  description: string | null;
  profiles: {
    username: string;
  };
}

const Album = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [userLists, setUserLists] = useState<{ id: string; title: string }[]>([]);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);

  useEffect(() => {
    loadAlbum();
    checkAuthAndStatuses();
    loadReviews();
    loadLists();
  }, [id]);

  useEffect(() => {
    if (userId) {
      loadUserLists();
    }
  }, [userId]);

  const loadUserLists = async () => {
    if (!userId) return;

    const { data } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
      setUserLists(data);
    }
  };

  const loadAlbum = async () => {
    try {
      const { data, error } = await supabase
        .from("albums")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setAlbum(data);
    } catch (error) {
      console.error("Error loading album:", error);
      toast({
        title: "Error",
        description: "Could not load album",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkAuthAndStatuses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setUserId(user.id);

    // Check favorite status
    const { data: favoriteData } = await supabase
      .from("statuses")
      .select("*")
      .eq("user_id", user.id)
      .eq("album_id", id)
      .eq("type", "favorite")
      .maybeSingle();

    setIsFavorite(!!favoriteData);

    // Check current status
    const { data: currentData } = await supabase
      .from("statuses")
      .select("*")
      .eq("user_id", user.id)
      .eq("album_id", id)
      .eq("type", "current")
      .maybeSingle();

    setIsCurrent(!!currentData);

    // Load user's review
    const { data: reviewData } = await supabase
      .from("reviews")
      .select("*, profiles(username)")
      .eq("user_id", user.id)
      .eq("album_id", id)
      .maybeSingle();

    if (reviewData) {
      setUserReview(reviewData as Review);
    }
  };

  const loadReviews = async () => {
    if (!id) return;

    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*, profiles(username)")
      .eq("album_id", id)
      .order("created_at", { ascending: false });

    if (reviewsData) {
      setReviews(reviewsData as Review[]);
    }
  };

  const loadLists = async () => {
    if (!id) return;

    const { data: listItemsData } = await supabase
      .from("list_items")
      .select("lists(id, title, description, user_id, profiles(username))")
      .eq("album_id", id);

    if (listItemsData) {
      const listsData = listItemsData
        .map((item: any) => item.lists)
        .filter(Boolean);
      setLists(listsData as List[]);
    }
  };

  const toggleFavorite = async () => {
    if (!userId || !id) return;

    try {
      if (isFavorite) {
        // Remove favorite
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast({ title: "Removed from favorites" });
      } else {
        // Add favorite
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "favorite",
          });

        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: id,
        });
        
        setIsFavorite(true);
        toast({ title: "Added to favorites" });
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast({
        title: "Error",
        description: "Could not update favorite status",
        variant: "destructive",
      });
    }
  };

  const toggleCurrent = async () => {
    if (!userId || !id) return;

    try {
      if (isCurrent) {
        // Remove current
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast({ title: "Removed from current" });
      } else {
        // Add current
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "current",
          });

        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: id,
        });
        
        setIsCurrent(true);
        toast({ title: "Added to current" });
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast({
        title: "Error",
        description: "Could not update current status",
        variant: "destructive",
      });
    }
  };

  const handleReviewSubmit = async (rating: number, body: string) => {
    if (!userId || !id) return;

    try {
      const { data, error } = await supabase
        .from("reviews")
        .upsert({
          user_id: userId,
          album_id: id,
          rating,
          body: body || null,
        }, {
          onConflict: "user_id,album_id",
        })
        .select("*, profiles(username)")
        .single();

      if (error) throw error;

      // Log activity
      await supabase.from("activities").insert({
        user_id: userId,
        type: "review",
        album_id: id,
      });

      sonnerToast.success("Review saved");
      
      // Update user review
      setUserReview(data as Review);
      
      // Reload all reviews
      loadReviews();
      
      // Close sheet
      setReviewSheetOpen(false);
    } catch (error) {
      console.error("Error saving review:", error);
      sonnerToast.error("Failed to save review");
    }
  };

  const handleArtistClick = async () => {
    if (!album) return;
    
    try {
      const artists = await searchArtists(album.artist_name);
      if (artists.length > 0) {
        navigate(`/artist/${artists[0].artistId}`);
      }
    } catch (error) {
      console.error("Error navigating to artist:", error);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <p>Loading...</p>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="p-8">
        <p>Album not found</p>
      </div>
    );
  }

  const handleAddToList = async (listId: string) => {
    if (!userId || !id) return;

    try {
      const { error } = await supabase.from("list_items").insert({
        list_id: listId,
        album_id: id,
      });

      if (error) {
        if (error.code === "23505") {
          sonnerToast.error("Album already in this list");
        } else {
          throw error;
        }
      } else {
        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: id,
          list_id: listId,
        });

        sonnerToast.success("Added to list");
      }
    } catch (error) {
      console.error("Error adding to list:", error);
      sonnerToast.error("Failed to add to list");
    }
  };

  return (
    <div className="p-8">
      <div>
        <div className="flex gap-6 mb-6">
          <div className="w-48 h-48 bg-muted flex-shrink-0">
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

          <div className="flex-1 space-y-2">
            <p 
              className="text-muted-foreground cursor-pointer hover:underline"
              onClick={handleArtistClick}
            >
              {album.artist_name}
            </p>
            <h1 className="text-2xl font-bold">{album.album_title}</h1>
            <p className="text-muted-foreground">{album.year || "—"}</p>
          </div>

          {userId && (
            <div className="flex gap-2">
              <Button
                variant={isFavorite ? "default" : "outline"}
                onClick={toggleFavorite}
                className="gap-2"
              >
                {isFavorite ? <Check size={16} /> : <Heart size={16} />}
                Favorite
              </Button>
              <Button
                variant={isCurrent ? "default" : "outline"}
                onClick={toggleCurrent}
                className="gap-2"
              >
                {isCurrent ? <Check size={16} /> : <Headphones size={16} />}
                Current
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <MoreHorizontal size={16} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => setReviewSheetOpen(true)}>
                    Write review
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-muted-foreground font-normal">
                    Add to list
                  </DropdownMenuLabel>
                  {userLists.length === 0 ? (
                    <DropdownMenuItem disabled>
                      No lists yet
                    </DropdownMenuItem>
                  ) : (
                    userLists.map((list) => (
                      <DropdownMenuItem
                        key={list.id}
                        onClick={() => handleAddToList(list.id)}
                      >
                        {list.title}
                      </DropdownMenuItem>
                    ))
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setCreateListOpen(true)}>
                    New list
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>

        {/* Tabs for Reviews and Lists */}
        <div className="mt-12">
          <Tabs defaultValue="reviews">
            <div className="flex justify-center">
              <TabsList>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
                <TabsTrigger value="lists">Lists</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="reviews" className="mt-6">
              <ReviewList reviews={reviews} album={album} />
            </TabsContent>
            <TabsContent value="lists" className="mt-6">
              {lists.length === 0 ? (
                <p className="text-muted-foreground text-center">Not in any lists yet.</p>
              ) : (
                <div className="space-y-4">
                  {lists.map((list) => (
                    <div
                      key={list.id}
                      onClick={() => navigate(`/list/${list.id}`)}
                      className="border p-4 rounded-lg cursor-pointer hover:bg-muted/50"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold">{list.title}</h3>
                          {list.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {list.description}
                            </p>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          by {list.profiles.username}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Review Sheet */}
      <Sheet open={reviewSheetOpen} onOpenChange={setReviewSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Write Review</SheetTitle>
          </SheetHeader>
          <div className="mt-6">
            <ReviewForm
              initialRating={userReview?.rating}
              initialBody={userReview?.body || ""}
              onSubmit={handleReviewSubmit}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* Create List Dialog */}
      {userId && (
        <CreateListDialog 
          userId={userId} 
          open={createListOpen}
          onOpenChange={setCreateListOpen}
          onListCreated={loadUserLists}
        />
      )}
    </div>
  );
};

export default Album;
