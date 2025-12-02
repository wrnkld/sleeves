import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Pencil, Trash2, X, GripVertical } from "lucide-react";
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
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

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
    setDragOverIndex(index);
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newAlbums = [...editedAlbums];
    const draggedAlbum = newAlbums[draggedIndex];
    newAlbums.splice(draggedIndex, 1);
    newAlbums.splice(index, 0, draggedAlbum);
    setEditedAlbums(newAlbums);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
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
      <div className="p-8">
        <p>Loading...</p>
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
          <div className="flex items-center gap-3">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Avatar 
                    className="w-8 h-8 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => navigate(`/u/${list.profiles.username}`)}
                  >
                    {list.profiles.avatar_url && (
                      <AvatarImage src={list.profiles.avatar_url} alt={list.profiles.username} />
                    )}
                    <AvatarFallback className="text-sm">
                      {list.profiles.username[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{list.profiles.username}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <h1 className="text-2xl font-bold">{list.title}</h1>
          </div>
          
          {isOwner && (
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
        )}
        </div>
      </div>

      <AlbumGrid 
        albums={albums}
        onAlbumClick={(albumId) => navigate(`/album/${albumId}`)}
      />

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Edit list</DialogTitle>
          </DialogHeader>
          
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
              <div className="border rounded-md overflow-hidden mt-2">
                {editedAlbums.map((album, index) => (
                  <div 
                    key={album.id} 
                    className={`flex items-center gap-2 p-2 border-b last:border-b-0 transition-all duration-200 ease-out
                      ${draggedIndex === index ? 'opacity-50 scale-[0.98] bg-muted shadow-inner' : ''}
                      ${dragOverIndex === index && draggedIndex !== index ? 'bg-accent/50 border-l-2 border-l-primary' : ''}
                      ${draggedIndex !== null && draggedIndex !== index ? 'hover:bg-accent/30' : ''}
                    `}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDrop={(e) => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                  >
                    <GripVertical className={`h-4 w-4 text-muted-foreground cursor-grab active:cursor-grabbing transition-transform ${draggedIndex === index ? 'scale-110' : ''}`} />
                    {album.artwork_url && (
                      <img src={album.artwork_url} alt={album.album_title} className="w-10 h-10 object-cover rounded-sm" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{album.album_title}</p>
                      <p className="text-xs text-muted-foreground truncate">{album.artist_name}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveAlbum(album.id)}
                      className="opacity-60 hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {editedAlbums.length === 0 && (
                  <p className="text-sm text-muted-foreground p-4">No albums in this list</p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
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
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete list</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this list? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-start">
            <AlertDialogAction onClick={handleDeleteList}>
              Delete
            </AlertDialogAction>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default List;
