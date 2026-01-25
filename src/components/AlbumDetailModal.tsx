import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getAlbumDetails } from "@/lib/apple-music";
import { generateClientArtistSlug } from "@/lib/album-utils";
import { toast } from "sonner";
import { Heart, ListPlus, Headphones, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import CreateListDialog from "./CreateListDialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id: string;
  slug: string;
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

interface AlbumDetailModalProps {
  album: Album | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatDuration = (ms: number): string => {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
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
    return <p className="text-muted-foreground py-4 text-center text-sm">No tracks available</p>;
  }

  return (
    <div className="space-y-0">
      {tracks.map((track) => (
        <div
          key={track.id}
          className="relative flex items-center gap-3 py-2"
        >
          <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />
          <span className="text-muted-foreground text-xs w-4 shrink-0 flex items-center justify-center">
            {track.trackNumber}
          </span>
          <span className="text-sm flex-1 min-w-0 truncate">{track.name}</span>
          <span className="text-muted-foreground text-xs shrink-0">
            {formatDuration(track.durationMs)}
          </span>
        </div>
      ))}
    </div>
  );
};

const AlbumDetailModal = ({ album, open, onOpenChange }: AlbumDetailModalProps) => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);
  const [isFavoritePending, setIsFavoritePending] = useState(false);
  const [isCurrentPending, setIsCurrentPending] = useState(false);
  const [albumDetails, setAlbumDetails] = useState<AlbumDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [userLists, setUserLists] = useState<{ id: string; title: string; containsAlbum: boolean }[]>([]);
  const [createListDialogOpen, setCreateListDialogOpen] = useState(false);

  // Reset state when album changes
  // Reset state when album changes
  useEffect(() => {
    if (!album) return;
    
    setAlbumDetails(null);
    setUserLists([]);
  }, [album?.id]);

  // Load user auth and statuses
  useEffect(() => {
    if (!album?.id || !open) return;

    const loadAuthAndStatuses = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      setUserId(user.id);

      const [favoriteData, currentData] = await Promise.all([
        supabase
          .from("statuses")
          .select("*")
          .eq("user_id", user.id)
          .eq("album_id", album.id)
          .eq("type", "favorite")
          .maybeSingle(),
        supabase
          .from("statuses")
          .select("*")
          .eq("user_id", user.id)
          .eq("album_id", album.id)
          .eq("type", "current")
          .maybeSingle(),
      ]);

      setIsFavorite(!!favoriteData.data);
      setIsCurrent(!!currentData.data);
    };

    loadAuthAndStatuses();
  }, [album?.id, open]);

  // Load album details from Apple Music
  useEffect(() => {
    if (!album?.apple_music_id || !open) return;

    const loadDetails = async () => {
      setLoadingDetails(true);
      try {
        const details = await getAlbumDetails(album.apple_music_id);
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

    loadDetails();
  }, [album?.apple_music_id, open]);

  // Load user lists
  useEffect(() => {
    if (!userId || !album?.id || !open) return;

    const loadUserLists = async () => {
      const { data } = await supabase
        .from("lists")
        .select("id, title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (data) {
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

    loadUserLists();
  }, [userId, album?.id, open]);

  const toggleFavorite = async () => {
    if (!userId || !album?.id || isFavoritePending) return;
    
    setIsFavoritePending(true);
    try {
      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "favorite");
        
        await supabase
          .from("activities")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast.success("Removed from favorites");
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: album.id,
          type: "favorite",
        });
        
        await supabase.from("activities").insert({
          user_id: userId,
          album_id: album.id,
          type: "favorite",
        });
        
        setIsFavorite(true);
        toast.success("Added to favorites");
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Failed to update favorite");
    } finally {
      setIsFavoritePending(false);
    }
  };

  const toggleCurrent = async () => {
    if (!userId || !album?.id || isCurrentPending) return;
    
    setIsCurrentPending(true);
    try {
      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "current");
        
        await supabase
          .from("activities")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", album.id)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast.success("Removed from currents");
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: album.id,
          type: "current",
        });
        
        await supabase.from("activities").insert({
          user_id: userId,
          album_id: album.id,
          type: "current",
        });
        
        setIsCurrent(true);
        toast.success("Added to currents");
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Failed to update current");
    } finally {
      setIsCurrentPending(false);
    }
  };

  const handleAddToList = async (listId: string, alreadyInList: boolean) => {
    if (!album?.id) return;

    try {
      if (alreadyInList) {
        await supabase
          .from("list_items")
          .delete()
          .eq("list_id", listId)
          .eq("album_id", album.id);
        
        setUserLists((prev) =>
          prev.map((l) => (l.id === listId ? { ...l, containsAlbum: false } : l))
        );
        toast.success("Removed from list");
      } else {
        const { data: lastItem } = await supabase
          .from("list_items")
          .select("position")
          .eq("list_id", listId)
          .order("position", { ascending: false })
          .limit(1)
          .maybeSingle();

        const nextPosition = (lastItem?.position ?? -1) + 1;

        await supabase.from("list_items").insert({
          list_id: listId,
          album_id: album.id,
          position: nextPosition,
        });
        
        setUserLists((prev) =>
          prev.map((l) => (l.id === listId ? { ...l, containsAlbum: true } : l))
        );
        toast.success("Added to list");
      }
    } catch (error) {
      console.error("Error updating list:", error);
      toast.error("Failed to update list");
    }
  };

  const handleArtistClick = () => {
    if (!album?.artist_name) return;
    const artistSlug = generateClientArtistSlug(album.artist_name);
    onOpenChange(false);
    navigate(`/artist/${artistSlug}`);
  };

  const reloadUserLists = async () => {
    if (!userId || !album?.id) return;

    const { data } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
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

  if (!album) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
          <VisuallyHidden>
            <DialogTitle>{album.album_title} by {album.artist_name}</DialogTitle>
          </VisuallyHidden>

          <div className="flex flex-col md:flex-row">
            {/* Left: Album artwork - square aspect ratio */}
            <div className="w-full md:w-1/2 flex-shrink-0 aspect-square bg-muted">
              {album.artwork_url ? (
                <img
                  src={album.artwork_url.replace("600x600", "1200x1200")}
                  alt={`${album.album_title} by ${album.artist_name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No cover
                </div>
              )}
            </div>

            {/* Right: Album details - height matches artwork on desktop */}
            <div className="w-full md:w-1/2 bg-background flex flex-col md:aspect-square overflow-hidden">
              <ScrollArea className="flex-1 h-full">
                <div className="p-6 space-y-4">
                  {/* Album info */}
                  <div className="space-y-2">
                    <p
                      className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                      onClick={handleArtistClick}
                    >
                      {album.artist_name}
                    </p>
                    <h2 className="text-xl font-bold">{album.album_title}</h2>
                    <p className="text-sm text-muted-foreground">{album.year || "—"}</p>
                  </div>

                  {/* Action buttons */}
                  {userId && (
                    <TooltipProvider>
                      <div className="flex gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              onClick={toggleCurrent}
                              disabled={isCurrentPending}
                              className={`h-8 rounded-md transition-colors duration-200 ${
                                isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"
                              }`}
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
                              disabled={isFavoritePending}
                              className={`h-8 rounded-md transition-colors duration-200 ${
                                isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"
                              }`}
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
                                <Button variant="outline" size="icon" className="h-8 w-8 rounded-md">
                                  <ListPlus className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Add to list</p>
                            </TooltipContent>
                          </Tooltip>
                          <DropdownMenuContent align="start" className="w-56 rounded-md">
                            <DropdownMenuItem onClick={() => setCreateListDialogOpen(true)}>
                              New list
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {userLists.length === 0 ? (
                              <DropdownMenuItem disabled>No lists yet</DropdownMenuItem>
                            ) : (
                              userLists.map((list) => (
                                <DropdownMenuItem
                                  key={list.id}
                                  onClick={() => handleAddToList(list.id, list.containsAlbum)}
                                  className="flex items-center justify-between"
                                >
                                  <span>{list.title}</span>
                                  {list.containsAlbum && <Check className="w-4 h-4 text-muted-foreground" />}
                                </DropdownMenuItem>
                              ))
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TooltipProvider>
                  )}

                  {/* Track list */}
                  <div className="mt-4">
                    <TrackList tracks={albumDetails?.tracks} loading={loadingDetails} />
                  </div>
                </div>
              </ScrollArea>
            </div>
          </div>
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
          onListCreated={reloadUserLists}
        />
      )}
    </>
  );
};

export default AlbumDetailModal;
