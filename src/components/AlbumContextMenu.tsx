import { useState, useEffect } from "react";
import { Heart, Headphones, Check, PenLine, ListPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ReviewForm from "@/components/ReviewForm";

interface AppleMusicData {
  appleId: string;
  artistName: string;
  albumTitle: string;
  artworkUrl: string;
  year: number;
}

interface UserList {
  id: string;
  title: string;
  containsAlbum: boolean;
}

interface AlbumContextMenuProps {
  children: React.ReactNode;
  albumId?: string;
  appleMusicData?: AppleMusicData;
  onStatusChange?: () => void;
}

const AlbumContextMenu = ({ children, albumId, appleMusicData, onStatusChange }: AlbumContextMenuProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [resolvedAlbumId, setResolvedAlbumId] = useState<string | null>(albumId || null);
  const [existingReview, setExistingReview] = useState<{ rating: number; body: string } | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [createListDialogOpen, setCreateListDialogOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUser();
  }, []);

  useEffect(() => {
    setResolvedAlbumId(albumId || null);
  }, [albumId]);

  // Pre-fetch statuses for known albums when user is available
  useEffect(() => {
    if (userId && albumId) {
      fetchStatusesForAlbum(albumId);
    }
  }, [userId, albumId]);

  const ensureAlbumExists = async (): Promise<string | null> => {
    if (resolvedAlbumId) return resolvedAlbumId;
    if (!appleMusicData) return null;

    const { data: existing } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", appleMusicData.appleId)
      .maybeSingle();

    if (existing) {
      setResolvedAlbumId(existing.id);
      return existing.id;
    }

    const { data: slug } = await supabase.rpc("generate_album_slug", {
      album_title: appleMusicData.albumTitle,
      artist_name: appleMusicData.artistName,
    });

    const { data: newAlbum, error } = await supabase
      .from("albums")
      .insert({
        apple_music_id: appleMusicData.appleId,
        album_title: appleMusicData.albumTitle,
        artist_name: appleMusicData.artistName,
        artwork_url: appleMusicData.artworkUrl,
        year: appleMusicData.year,
        slug: slug || "",
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error creating album:", error);
      return null;
    }

    setResolvedAlbumId(newAlbum.id);
    return newAlbum.id;
  };

  const fetchStatusesForAlbum = async (id: string) => {
    if (!userId || !id) return;

    const { data } = await supabase
      .from("statuses")
      .select("type")
      .eq("user_id", userId)
      .eq("album_id", id);

    if (data) {
      setIsFavorite(data.some(s => s.type === "favorite"));
      setIsCurrent(data.some(s => s.type === "current"));
    }

    const { data: reviewData } = await supabase
      .from("reviews")
      .select("rating, body")
      .eq("user_id", userId)
      .eq("album_id", id)
      .maybeSingle();

    setExistingReview(reviewData);
  };

  const fetchUserLists = async (currentAlbumId: string | null) => {
    if (!userId) return;

    const { data: lists } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (!lists) return;

    if (currentAlbumId) {
      const { data: listItems } = await supabase
        .from("list_items")
        .select("list_id")
        .eq("album_id", currentAlbumId);

      const listIdsWithAlbum = new Set(listItems?.map(item => item.list_id) || []);

      setUserLists(lists.map(list => ({
        ...list,
        containsAlbum: listIdsWithAlbum.has(list.id),
      })));
    } else {
      setUserLists(lists.map(list => ({ ...list, containsAlbum: false })));
    }
  };

  const fetchStatuses = async () => {
    const id = resolvedAlbumId || (appleMusicData ? await getAlbumIdIfExists() : null);
    if (id) {
      await fetchStatusesForAlbum(id);
      await fetchUserLists(id);
    } else {
      await fetchUserLists(null);
    }
  };

  const getAlbumIdIfExists = async (): Promise<string | null> => {
    if (!appleMusicData) return null;
    const { data } = await supabase
      .from("albums")
      .select("id")
      .eq("apple_music_id", appleMusicData.appleId)
      .maybeSingle();
    return data?.id || null;
  };

  const toggleFavorite = async () => {
    if (!userId) {
      toast.error("Sign in to add favorites");
      return;
    }

    const id = await ensureAlbumExists();
    if (!id) return;

    try {
      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast.success("Removed from favorites");
        onStatusChange?.();
      } else {
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "favorite",
          });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: id,
        });
        
        setIsFavorite(true);
        toast.success("Added to favorites");
        onStatusChange?.();
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Could not update");
    }
  };

  const toggleCurrent = async () => {
    if (!userId) {
      toast.error("Sign in to add to current");
      return;
    }

    const id = await ensureAlbumExists();
    if (!id) return;

    try {
      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", id)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast.success("Removed from current");
        onStatusChange?.();
      } else {
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: id,
            type: "current",
          });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: id,
        });
        
        setIsCurrent(true);
        toast.success("Added to current");
        onStatusChange?.();
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Could not update");
    }
  };

  const handleWriteReview = async () => {
    if (!userId) {
      toast.error("Sign in to write a review");
      return;
    }
    
    const id = await ensureAlbumExists();
    if (!id) return;
    
    setReviewDialogOpen(true);
  };

  const handleReviewSubmit = async (rating: number, body: string) => {
    const id = resolvedAlbumId;
    if (!userId || !id) return;

    const { error } = await supabase
      .from("reviews")
      .upsert({
        user_id: userId,
        album_id: id,
        rating,
        body,
      }, {
        onConflict: "user_id,album_id",
      });

    if (error) {
      console.error("Error saving review:", error);
      toast.error("Failed to save review");
      return;
    }

    if (!existingReview) {
      await supabase.from("activities").insert({
        user_id: userId,
        type: "review",
        album_id: id,
      });
    }

    toast.success("Review saved");
    setExistingReview({ rating, body });
    setReviewDialogOpen(false);
    onStatusChange?.();
  };

  const handleAddToList = async (listId: string) => {
    if (!userId) {
      toast.error("Sign in to add to list");
      return;
    }

    // Optimistically update the checkmark immediately
    setUserLists(prev => prev.map(list => 
      list.id === listId ? { ...list, containsAlbum: true } : list
    ));

    const id = await ensureAlbumExists();
    if (!id) {
      // Revert if album creation failed
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, containsAlbum: false } : list
      ));
      return;
    }

    try {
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
        album_id: id,
        position: nextPosition,
      });

      if (error) {
        // Revert optimistic update on error
        setUserLists(prev => prev.map(list => 
          list.id === listId ? { ...list, containsAlbum: false } : list
        ));
        if (error.code === "23505") {
          toast.error("Album already in list");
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

        toast.success("Added to list");
        onStatusChange?.();
      }
    } catch (error) {
      // Revert optimistic update on error
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, containsAlbum: false } : list
      ));
      console.error("Error adding to list:", error);
      toast.error("Failed to add to list");
    }
  };

  const handleCreateList = async () => {
    if (!userId || !newListTitle.trim()) return;

    const id = await ensureAlbumExists();
    if (!id) return;

    try {
      const { data: newList, error: listError } = await supabase
        .from("lists")
        .insert({
          user_id: userId,
          title: newListTitle.trim(),
        })
        .select()
        .single();

      if (listError) throw listError;

      const { error: itemError } = await supabase.from("list_items").insert({
        list_id: newList.id,
        album_id: id,
        position: 0,
      });

      if (itemError) throw itemError;

      await supabase.from("activities").insert([
        {
          user_id: userId,
          type: "list_create",
          list_id: newList.id,
        },
        {
          user_id: userId,
          type: "list_add",
          album_id: id,
          list_id: newList.id,
        },
      ]);

      toast.success("List created");
      setNewListTitle("");
      setCreateListDialogOpen(false);
      onStatusChange?.();
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    }
  };

  return (
    <>
      <ContextMenu onOpenChange={(open) => open && fetchStatuses()}>
        <ContextMenuTrigger asChild>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onClick={toggleFavorite} className="gap-2">
            <Heart className="h-4 w-4" />
            Favorite
            {isFavorite && <Check className="h-4 w-4 ml-auto" />}
          </ContextMenuItem>
          <ContextMenuItem onClick={toggleCurrent} className="gap-2">
            <Headphones className="h-4 w-4" />
            Current
            {isCurrent && <Check className="h-4 w-4 ml-auto" />}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={handleWriteReview} className="gap-2">
            <PenLine className="h-4 w-4" />
            {existingReview ? "Edit review" : "Write review"}
          </ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger className="gap-2">
              <ListPlus className="h-4 w-4" />
              Add to list
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-48">
              <ContextMenuItem onClick={() => {
                if (!userId) {
                  toast.error("Sign in to create a list");
                  return;
                }
                setCreateListDialogOpen(true);
              }}>
                New list
              </ContextMenuItem>
              <ContextMenuSeparator />
              {userLists.length === 0 ? (
                <ContextMenuItem disabled>No lists yet</ContextMenuItem>
              ) : (
                userLists.map((list) => (
                  <ContextMenuItem
                    key={list.id}
                    onClick={() => handleAddToList(list.id)}
                    className="flex items-center justify-between"
                  >
                    <span>{list.title}</span>
                    {list.containsAlbum && (
                      <Check className="w-4 h-4 text-muted-foreground" />
                    )}
                  </ContextMenuItem>
                ))
              )}
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{existingReview ? "Edit review" : "Write review"}</DialogTitle>
          </DialogHeader>
          <ReviewForm
            initialRating={existingReview?.rating || 0}
            initialBody={existingReview?.body || ""}
            onSubmit={handleReviewSubmit}
            onCancel={() => setReviewDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Create List Dialog */}
      <Dialog open={createListDialogOpen} onOpenChange={setCreateListDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create new list</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateList(); }} className="space-y-4">
            <Input
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="List name"
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={!newListTitle.trim()}>
                Create
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setCreateListDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AlbumContextMenu;
