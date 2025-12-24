import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import ListCard from "./ListCard";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface List {
  id: string;
  title: string;
  artwork_url?: string | null;
  album_count?: number;
  profiles?: { username: string };
}

interface ListGridProps {
  lists: List[];
  showOwner?: boolean;
  onListClick?: (listId: string) => void;
  emptyMessage?: string;
  isOwner?: boolean;
  onListUpdated?: () => void;
}

const ListGrid = ({ 
  lists, 
  showOwner = false, 
  onListClick, 
  emptyMessage = "No lists found",
  isOwner = false,
  onListUpdated
}: ListGridProps) => {
  const navigate = useNavigate();
  const [editingList, setEditingList] = useState<List | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEditClick = (list: List) => {
    setEditingList(list);
    setEditedTitle(list.title);
    setShowDeleteConfirm(false);
    setEditDialogOpen(true);
  };

  const handleSave = async () => {
    if (!editingList || !editedTitle.trim()) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("lists")
        .update({ title: editedTitle.trim() })
        .eq("id", editingList.id);

      if (error) throw error;

      toast.success("List saved");
      setEditDialogOpen(false);
      onListUpdated?.();
      navigate(`/list/${editingList.id}`);
    } catch (error) {
      console.error("Error updating list:", error);
      toast.error("Failed to save list");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingList) return;

    setIsDeleting(true);
    try {
      // Delete list items first
      await supabase
        .from("list_items")
        .delete()
        .eq("list_id", editingList.id);

      // Delete the list
      const { error } = await supabase
        .from("lists")
        .delete()
        .eq("id", editingList.id);

      if (error) throw error;

      toast.success("List deleted");
      setEditDialogOpen(false);
      onListUpdated?.();
    } catch (error) {
      console.error("Error deleting list:", error);
      toast.error("Failed to delete list");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (lists.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
        {lists.map((list) => {
          if (isOwner) {
            return (
              <ContextMenu key={list.id}>
                <ContextMenuTrigger>
                  <ListCard
                    id={list.id}
                    title={list.title}
                    artworkUrl={list.artwork_url}
                    albumCount={list.album_count}
                    ownerUsername={showOwner ? list.profiles?.username : undefined}
                    onClick={() => onListClick?.(list.id)}
                  />
                </ContextMenuTrigger>
                <ContextMenuContent className="w-48">
                  <ContextMenuItem
                    onClick={() => handleEditClick(list)}
                    className="cursor-pointer flex items-center"
                  >
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit list
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          }

          return (
            <ListCard
              key={list.id}
              id={list.id}
              title={list.title}
              artworkUrl={list.artwork_url}
              albumCount={list.album_count}
              ownerUsername={showOwner ? list.profiles?.username : undefined}
              onClick={() => onListClick?.(list.id)}
            />
          );
        })}
      </div>

      {/* Edit List Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setShowDeleteConfirm(false);
        }
        setEditDialogOpen(open);
      }}>
        <DialogContent className="sm:max-w-md">
          {showDeleteConfirm ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete list</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete your list.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex-row justify-start">
                <Button 
                  size="sm" 
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Edit list</DialogTitle>
              </DialogHeader>
              <div className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="list-title">Title</Label>
                  <Input
                    id="list-title"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    placeholder="List title"
                  />
                </div>
              </div>
              <DialogFooter className="flex-row justify-start mt-6">
                <Button 
                  size="sm" 
                  onClick={handleSave}
                  disabled={isSaving || !editedTitle.trim()}
                >
                  {isSaving ? "Saving..." : "Save"}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="ml-auto text-destructive hover:text-destructive"
                >
                  Delete
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ListGrid;