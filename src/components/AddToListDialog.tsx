import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface List {
  id: string;
  title: string;
}

interface AddToListDialogProps {
  albumId: string;
  userId: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const AddToListDialog = ({ albumId, userId, open: externalOpen, onOpenChange }: AddToListDialogProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const [lists, setLists] = useState<List[]>([]);
  const [newListTitle, setNewListTitle] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadLists();
    }
  }, [open]);

  const loadLists = async () => {
    const { data } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (data) {
      setLists(data);
    }
  };

  const handleAddToList = async (listId: string) => {
    setLoading(true);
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
        // Log activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: albumId,
          list_id: listId,
        });

        toast.success("Added to list");
        setOpen(false);
      }
    } catch (error) {
      console.error("Error adding to list:", error);
      toast.error("Failed to add to list");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;

    setLoading(true);
    try {
      const { data: newList, error: listError } = await supabase
        .from("lists")
        .insert({
          user_id: userId,
          title: newListTitle.trim(),
          slug: "",
        })
        .select()
        .single();

      if (listError) throw listError;

      const { error: itemError } = await supabase.from("list_items").insert({
        list_id: newList.id,
        album_id: albumId,
        position: 0,
      });

      if (itemError) throw itemError;

      // Log activities
      await supabase.from("activities").insert([
        {
          user_id: userId,
          type: "list_create",
          list_id: newList.id,
        },
        {
          user_id: userId,
          type: "list_add",
          album_id: albumId,
          list_id: newList.id,
        },
      ]);

      toast.success("List created");
      setNewListTitle("");
      setOpen(false);
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    } finally {
      setLoading(false);
    }
  };

  const isControlled = externalOpen !== undefined;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button variant="outline">Add to List</Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add to List</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {lists.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Your Lists</p>
              <div className="space-y-2">
                {lists.map((list) => (
                  <Button
                    key={list.id}
                    onClick={() => handleAddToList(list.id)}
                    disabled={loading}
                    variant="outline"
                    className="w-full justify-start"
                  >
                    {list.title}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="text-sm font-medium mb-2">Create New List</p>
            <form onSubmit={handleCreateAndAdd} className="flex gap-2">
              <Input
                value={newListTitle}
                onChange={(e) => setNewListTitle(e.target.value)}
                placeholder="List title"
              />
              <Button type="submit" size="sm" disabled={loading || !newListTitle.trim()}>
                Create & Add
              </Button>
            </form>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddToListDialog;
