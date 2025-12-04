import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Pencil, Trash2, X, GripVertical, Disc3 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const listTitleSchema = z.string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(100, "Title must be less than 100 characters");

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
}

const List = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [list, setList] = useState<List | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedAlbums, setEditedAlbums] = useState<Album[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const touchStartY = useRef<number>(0);
  const albumListRef = useRef<HTMLDivElement>(null);
  const dragTargetIndex = useRef<number | null>(null);
  const isDragging = useRef<boolean>(false);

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
      setIsEditDialogOpen(true);
    }
  };

  const handleTitleSave = async () => {
    if (!list || !currentUserId || currentUserId !== list.user_id) return;

    try {
      const validatedTitle = listTitleSchema.parse(editedTitle);
      
      setIsSaving(true);
      
      // Update title
      const { error: titleError } = await supabase
        .from("lists")
        .update({ title: validatedTitle })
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

      // Update positions for all remaining albums
      for (let i = 0; i < editedAlbums.length; i++) {
        const { error: updateError } = await supabase
          .from("list_items")
          .update({ position: i })
          .eq("list_id", list.id)
          .eq("album_id", editedAlbums[i].id);

        if (updateError) throw updateError;
      }

      setList({ ...list, title: validatedTitle });
      setAlbums(editedAlbums);
      toast.success("List updated");
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        console.error("Error updating list:", error);
        toast.error("Failed to update list");
      }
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
      navigate(`/u/${list.profiles.username}`);
    } catch (error) {
      console.error("Error deleting list:", error);
      toast.error("Failed to delete list");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 text-muted-foreground py-8">
        <Disc3 className="w-4 h-4 animate-spin-slow" />
        Loading...
      </div>
    );
  }

  if (!list) {
    return (
      <div className="p-8">
        <p>List not found</p>
      </div>
    );
  }

  const isOwner = currentUserId === list.user_id;

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-bold">{list.title}</h1>
          
          {isOwner ? (
            <TooltipProvider>
              <div className="flex gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleEditClick}
                      className="h-8 w-8 rounded-lg"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Edit list</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setIsDeleteDialogOpen(true)}
                      className="h-8 w-8 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Delete list</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </TooltipProvider>
          ) : (
            <div 
              className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors"
              onClick={() => navigate(`/u/${list.profiles.username}?tab=lists`)}
            >
              <span className="text-sm text-muted-foreground">{list.profiles.username}</span>
              <Avatar className="w-8 h-8">
                {list.profiles.avatar_url && (
                  <AvatarImage src={list.profiles.avatar_url} alt={list.profiles.username} />
                )}
                <AvatarFallback className="text-sm">
                  {list.profiles.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
        </div>
      </div>

      <AlbumGrid 
        albums={albums}
        onAlbumClick={(albumId) => navigate(`/album/${albumId}`)}
      />

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Edit list</DialogTitle>
          </DialogHeader>
          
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
                <p className="text-xs text-muted-foreground mt-1">Drag to reorder. First album is the cover.</p>
                {editedAlbums.length === 0 ? (
                  <p className="text-sm text-muted-foreground mt-2">No albums in this list</p>
                ) : (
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
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-6">
            <Button
              size="sm"
              onClick={async () => {
                await handleTitleSave();
                setIsEditDialogOpen(false);
              }}
              disabled={isSaving}
            >
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete list</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this list? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button size="sm" onClick={handleDeleteList}>
              Delete
            </Button>
            <Button size="sm" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default List;
