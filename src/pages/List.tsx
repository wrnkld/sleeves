import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pencil, X, GripVertical } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useProfileAlbumActions } from "@/hooks/useProfileAlbumActions";
import { listTitleSchema, validateInput, isValidationError } from "@/lib/validation";
import { getAvatarColor } from "@/lib/avatar-utils";
import { useNavHeader } from "@/contexts/NavHeaderContext";

interface List {
  id: string;
  title: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  };
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug?: string;
}

const List = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [list, setList] = useState<List | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedAlbums, setEditedAlbums] = useState<Album[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const touchStartY = useRef<number>(0);
  const albumListRef = useRef<HTMLDivElement>(null);
  const dragTargetIndex = useRef<number | null>(null);
  const isDragging = useRef<boolean>(false);
  const showLoader = useStableLoading(loading);
  const { userId, statuses, toggleFavorite, toggleCurrent } = useProfileAlbumActions(albums);
  const { setPageTitle, setIsOwnContent, reset } = useNavHeader();

  // Set document title
  useDocumentTitle(list?.title || null);

  // Set nav header context when list loads
  useEffect(() => {
    if (list && currentUserId) {
      const isOwner = currentUserId === list.user_id;
      const title = isOwner 
        ? list.title 
        : `${list.title} by ${list.profiles.username}`;
      setPageTitle(title);
      setIsOwnContent(isOwner);
    }
    return () => reset();
  }, [list, currentUserId, setPageTitle, setIsOwnContent, reset]);

  useEffect(() => {
    loadList();
    loadCurrentUser();
  }, [id]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);
    }
  };

  const loadList = async () => {
    try {
      // Load list
      const { data: listData, error: listError } = await supabase
        .from("lists")
        .select("*, profiles(username, avatar_url)")
        .eq("id", id)
        .single();

      if (listError) throw listError;
      setList(listData);

      // Load list items with albums ordered by position
      const { data: itemsData, error: itemsError } = await supabase
        .from("list_items")
        .select("albums(*), position")
        .eq("list_id", id)
        .order("position", { ascending: true });

      if (!itemsError && itemsData) {
        setAlbums(itemsData.map((item: any) => item.albums).filter(Boolean));
      }
    } catch (error) {
      console.error("Error loading list:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = () => {
    if (list) {
      setEditedTitle(list.title);
      setEditedAlbums([...albums]);
      setShowDeleteConfirm(false);
      setIsEditDialogOpen(true);
    }
  };

  const handleTitleSave = async (): Promise<boolean> => {
    if (!list || !currentUserId || currentUserId !== list.user_id) return false;

    // Validate title
    const titleResult = validateInput(listTitleSchema, editedTitle);
    if (isValidationError(titleResult)) {
      toast.error(titleResult.error);
      return false;
    }

    setIsSaving(true);
    try {
      // Update title with validated data
      const { error: titleError } = await supabase
        .from("lists")
        .update({ title: titleResult.data })
        .eq("id", list.id)
        .eq("user_id", currentUserId);

      if (titleError) throw titleError;

      // Find albums that were removed
      const removedAlbums = albums.filter(
        album => !editedAlbums.find(ea => ea.id === album.id)
      );

      // Delete removed albums from list_items
      if (removedAlbums.length > 0) {
        const { error: deleteError } = await supabase
          .from("list_items")
          .delete()
          .eq("list_id", list.id)
          .in("album_id", removedAlbums.map(a => a.id));

        if (deleteError) throw deleteError;
      }

      // Update positions for all remaining albums in a single upsert
      if (editedAlbums.length > 0) {
        const positionUpdates = editedAlbums.map((album, i) => ({
          list_id: list.id,
          album_id: album.id,
          position: i,
        }));

        const { error: updateError } = await supabase
          .from("list_items")
          .upsert(positionUpdates, { onConflict: "list_id,album_id" });

        if (updateError) throw updateError;
      }

      // Reload from DB to ensure local state matches server truth
      await loadList();
      toast.success("List updated");
      return true;
    } catch (error) {
      console.error("Error updating list:", error);
      toast.error("Failed to update list");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveAlbum = (albumId: string) => {
    setEditedAlbums(editedAlbums.filter(album => album.id !== albumId));
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newAlbums = [...editedAlbums];
    const draggedAlbum = newAlbums[draggedIndex];
    newAlbums.splice(draggedIndex, 1);
    newAlbums.splice(index, 0, draggedAlbum);
    setEditedAlbums(newAlbums);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Touch event handlers for mobile - optimized to reduce flickering
  const handleTouchStart = (e: React.TouchEvent, index: number) => {
    e.preventDefault();
    touchStartY.current = e.touches[0].clientY;
    isDragging.current = true;
    dragTargetIndex.current = index;
    setDraggedIndex(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current || draggedIndex === null || !albumListRef.current) return;
    e.preventDefault();
    
    const touchY = e.touches[0].clientY;
    const albumItems = albumListRef.current.querySelectorAll('[data-album-item]');
    
    let newTargetIndex = draggedIndex;
    
    for (let i = 0; i < albumItems.length; i++) {
      const item = albumItems[i];
      const rect = item.getBoundingClientRect();
      const itemMiddle = rect.top + rect.height / 2;
      
      if (touchY < itemMiddle) {
        newTargetIndex = i;
        break;
      } else if (i === albumItems.length - 1) {
        newTargetIndex = albumItems.length - 1;
      }
    }
    
    // Only update if target changed
    if (newTargetIndex !== dragTargetIndex.current) {
      dragTargetIndex.current = newTargetIndex;
      
      const newAlbums = [...editedAlbums];
      const draggedAlbum = newAlbums[draggedIndex];
      newAlbums.splice(draggedIndex, 1);
      newAlbums.splice(newTargetIndex, 0, draggedAlbum);
      setEditedAlbums(newAlbums);
      setDraggedIndex(newTargetIndex);
    }
  };

  const handleTouchEnd = () => {
    isDragging.current = false;
    dragTargetIndex.current = null;
    setDraggedIndex(null);
  };

  const handleDeleteList = async () => {
    if (!list || !currentUserId || currentUserId !== list.user_id) return;

    try {
      const { error } = await supabase
        .from("lists")
        .delete()
        .eq("id", list.id)
        .eq("user_id", currentUserId);

      if (error) throw error;

      toast.success("List deleted");
      navigate(`/u/${list.profiles.username}?tab=lists`);
    } catch (error) {
      console.error("Error deleting list:", error);
      toast.error("Failed to delete list");
    }
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!list) {
    return (
      <div className="py-8 text-center text-muted-foreground">List not found</div>
    );
  }

  const isOwner = currentUserId === list.user_id;

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-bold">{list.title}</h1>
          
          {isOwner ? (
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleEditClick}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Edit list</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <div 
              className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors"
              onClick={() => navigate(`/u/${list.profiles.username}?tab=lists`)}
            >
              <Avatar className="w-6 h-6">
                {list.profiles.avatar_url && (
                  <AvatarImage src={list.profiles.avatar_url} alt={list.profiles.username} />
                )}
                <AvatarFallback
                  className={`text-xs text-white ${getAvatarColor(list.user_id)}`}
                >
                  {list.profiles.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors">{list.profiles.username}</span>
            </div>
          )}
        </div>
      </div>

      <AlbumGrid 
        albums={albums}
        onAlbumClick={(slug, e) => navigate(`/album/${slug}`)}
        emptyMessage="No albums yet"
        showQuickActions={!!userId}
        albumStatuses={statuses}
        onToggleFavorite={toggleFavorite}
        onToggleCurrent={toggleCurrent}
        userId={userId || undefined}
        onAlbumRemovedFromList={(listId, albumId) => {
          // If the album was removed from THIS list, remove it from local state immediately
          if (listId === id) {
            setAlbums(prev => prev.filter(a => a.id !== albumId));
          }
        }}
      />

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{showDeleteConfirm ? "Delete list" : "Edit list"}</DialogTitle>
          </DialogHeader>
          
          {showDeleteConfirm ? (
            <>
              <p className="text-sm text-muted-foreground">
                Are you sure you want to delete this list? This action cannot be undone.
              </p>
              <div className="flex gap-2 pt-6">
                <Button size="sm" onClick={handleDeleteList}>
                  Delete
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto -mx-6 px-6">
                <div className="mt-6 space-y-6">
                  <div>
                    <label className="text-sm font-medium block">Name</label>
                    <Input
                      value={editedTitle}
                      onChange={(e) => setEditedTitle(e.target.value)}
                      placeholder="List name"
                      className="mt-2"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium block">Albums</label>
                    {editedAlbums.length === 0 ? (
                      <p className="text-sm text-muted-foreground mt-2">No albums yet</p>
                    ) : (
                      <>
                        <p className="text-sm text-muted-foreground mt-1">Drag to reorder. First album is the cover.</p>
                        <div ref={albumListRef} className="border rounded-md overflow-hidden mt-2">
                        {editedAlbums.map((album, index) => (
                          <div 
                            key={album.id}
                            data-album-item
                            className={`flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 border-b last:border-b-0 bg-background touch-none
                              ${draggedIndex === index ? 'opacity-60 bg-muted' : ''}
                            `}
                            draggable
                            onDragStart={() => handleDragStart(index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDragEnd={handleDragEnd}
                            onTouchStart={(e) => handleTouchStart(e, index)}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                          >
                            <GripVertical className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0 text-muted-foreground cursor-grab active:cursor-grabbing" />
                            {album.artwork_url && (
                              <img src={album.artwork_url} alt={album.album_title} className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 object-cover rounded-sm" />
                            )}
                            <div className="flex-1 min-w-0 overflow-hidden">
                              <p className="text-xs sm:text-sm font-medium truncate">{album.album_title}</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{album.artist_name}</p>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="flex-shrink-0 h-7 w-7 sm:h-8 sm:w-8"
                              onClick={() => handleRemoveAlbum(album.id)}
                            >
                              <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                          </div>
                        ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-between w-full pt-6">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      const success = await handleTitleSave();
                      if (success) {
                        setIsEditDialogOpen(false);
                      }
                    }}
                    disabled={isSaving}
                  >
                    Save
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    Cancel
                  </Button>
                </div>
                <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(true)}>
                  Delete list
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default List;
