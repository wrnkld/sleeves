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
import { listTitleSchema, validateInput, isValidationError } from "@/lib/validation";

interface CreateListDialogProps {
  userId: string;
  /** Optional album ID to add to the list after creation */
  albumId?: string;
  onListCreated?: (listId: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** If true, navigates to the new list after creation (default: true when no albumId) */
  navigateAfterCreate?: boolean;
}

const CreateListDialog = ({ 
  userId, 
  albumId,
  onListCreated, 
  open: externalOpen, 
  onOpenChange,
  navigateAfterCreate,
}: CreateListDialogProps) => {
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);

  // Default: navigate if no albumId provided
  const shouldNavigate = navigateAfterCreate ?? !albumId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate title
    const titleResult = validateInput(listTitleSchema, title);
    if (isValidationError(titleResult)) {
      toast.error(titleResult.error);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.from("lists").insert({
        user_id: userId,
        title: titleResult.data,
        slug: "",
      }).select('id, slug').single();

      if (error) throw error;

      // Log list creation activity
      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_create",
        list_id: data.id,
      });

      // If albumId provided, add the album to the new list
      if (albumId) {
        const { error: itemError } = await supabase.from("list_items").insert({
          list_id: data.id,
          album_id: albumId,
          position: 0,
        });

        if (itemError) throw itemError;

        // Log list_add activity
        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: albumId,
          list_id: data.id,
        });

        toast.success("List and album added");
      } else {
        toast.success("List created");
      }

      setTitle("");
      setOpen(false);
      onListCreated?.(data.id);
      
      // Navigate to the new list if configured
      if (shouldNavigate && data?.slug) {
        navigate(`/list/${data.slug}`);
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
      <DialogContent onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>New list</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="list-title">Name</Label>
            <Input
              id="list-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My favorite albums"
              autoFocus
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
