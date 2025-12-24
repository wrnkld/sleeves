import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CreateListDialogProps {
  userId: string;
  onListCreated?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  albumIdToAdd?: string;
}

const CreateListDialog = ({ userId, onListCreated, open: externalOpen, onOpenChange, albumIdToAdd }: CreateListDialogProps) => {
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.from("lists").insert({
        user_id: userId,
        title: title.trim(),
      }).select('id').single();

      if (error) throw error;

      // Add album to list if provided
      if (albumIdToAdd && data?.id) {
        await supabase.from("list_items").insert({
          list_id: data.id,
          album_id: albumIdToAdd,
          position: 0,
        });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: albumIdToAdd,
          list_id: data.id,
        });
      }

      // Log activity
      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_create",
        list_id: data?.id,
      });

      toast.success("List created");
      setTitle("");
      setOpen(false);
      onListCreated?.();
      
      // Navigate to the new list
      if (data?.id) {
        navigate(`/list/${data.id}`);
      }
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {externalOpen === undefined && (
        <DialogTrigger asChild>
          <Button>Create List</Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New list</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="list-title">Name</Label>
            <Input
              id="list-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My favorite albums"
              className="mt-2"
              required
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={loading || !title.trim()} size="sm">
              {loading ? "Saving..." : "Save"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} size="sm">
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateListDialog;
