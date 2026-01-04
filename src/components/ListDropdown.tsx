import { useState, useEffect } from "react";
import { ListPlus, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface UserList {
  id: string;
  title: string;
  containsAlbum: boolean;
}

interface ListDropdownProps {
  albumId: string;
  userId: string;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Dropdown menu for adding albums to lists.
 * Shows user's lists with checkmarks for lists that already contain the album.
 * Includes option to create a new list.
 */
const ListDropdown = ({ albumId, userId, className, onOpenChange }: ListDropdownProps) => {
  const [lists, setLists] = useState<UserList[]>([]);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [loading, setLoading] = useState(false);

  const loadLists = async () => {
    // Get user's lists
    const { data: userLists } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (!userLists) return;

    // Check which lists contain this album
    const { data: listItems } = await supabase
      .from("list_items")
      .select("list_id")
      .eq("album_id", albumId)
      .in("list_id", userLists.map(l => l.id));

    const containingListIds = new Set(listItems?.map(li => li.list_id) || []);

    setLists(userLists.map(list => ({
      ...list,
      containsAlbum: containingListIds.has(list.id),
    })));
  };

  const handleToggleList = async (listId: string, containsAlbum: boolean) => {
    if (containsAlbum) {
      // Remove from list
      setLists(prev => prev.map(list =>
        list.id === listId ? { ...list, containsAlbum: false } : list
      ));

      try {
        const { error } = await supabase
          .from("list_items")
          .delete()
          .eq("list_id", listId)
          .eq("album_id", albumId);

        if (error) throw error;

        toast.success("Removed from list");
      } catch (error) {
        // Revert on error
        setLists(prev => prev.map(list =>
          list.id === listId ? { ...list, containsAlbum: true } : list
        ));
        console.error("Error removing from list:", error);
        toast.error("Failed to remove from list");
      }
    } else {
      // Add to list
      setLists(prev => prev.map(list =>
        list.id === listId ? { ...list, containsAlbum: true } : list
      ));

      try {
        // Get max position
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
          album_id: albumId,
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
            album_id: albumId,
            list_id: listId,
          });
          toast.success("Added to list");
        }
      } catch (error) {
        // Revert on error
        setLists(prev => prev.map(list =>
          list.id === listId ? { ...list, containsAlbum: false } : list
        ));
        console.error("Error adding to list:", error);
        toast.error("Failed to add to list");
      }
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;

    setLoading(true);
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

      // Add the album to the new list
      const { error: itemError } = await supabase.from("list_items").insert({
        list_id: newList.id,
        album_id: albumId,
        position: 0,
      });

      if (itemError) throw itemError;

      // Log activities
      await supabase.from("activities").insert([
        { user_id: userId, type: "list_create", list_id: newList.id },
        { user_id: userId, type: "list_add", album_id: albumId, list_id: newList.id },
      ]);

      toast.success("List created");
      setNewListTitle("");
      setCreateDialogOpen(false);
      
      // Add to local state
      setLists(prev => [{ id: newList.id, title: newList.title, containsAlbum: true }, ...prev]);
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Tooltip>
        <DropdownMenu
          onOpenChange={(open) => {
            onOpenChange?.(open);
            if (open) loadLists();
          }}
        >
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className={`h-8 w-8 rounded-lg transition-colors duration-200 bg-transparent ${className}`}
                onPointerDown={(e) => {
                  // Radix opens the menu on pointerdown; don't preventDefault here.
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  // Prevent the parent album-card link from activating.
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                <ListPlus className="w-4 h-4 flex-shrink-0" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-lg z-50">
            <DropdownMenuItem onClick={(e) => {
              e.stopPropagation();
              setCreateDialogOpen(true);
            }}>
              <Plus className="w-4 h-4 mr-2" />
              New list
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {lists.length === 0 ? (
              <DropdownMenuItem disabled>
                No lists yet
              </DropdownMenuItem>
            ) : (
              lists.map((list) => (
                <DropdownMenuItem
                  key={list.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleList(list.id, list.containsAlbum);
                  }}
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
        <TooltipContent>
          <p>Add to list</p>
        </TooltipContent>
      </Tooltip>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent onClick={(e) => e.stopPropagation()}>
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
                autoFocus
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={loading || !newListTitle.trim()}>
                {loading ? "Saving..." : "Save"}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ListDropdown;
