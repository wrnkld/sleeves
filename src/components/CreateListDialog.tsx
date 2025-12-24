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

interface AlbumMeta {
  appleId: string;
  artistName: string;
  albumTitle: string;
  year?: number;
  artworkUrl?: string;
}

interface CreateListDialogProps {
  userId: string;
  onListCreated?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  albumIdToAdd?: string;
  /** Album metadata for creating album in DB if it doesn't exist */
  albumMeta?: AlbumMeta;
}

const CreateListDialog = ({ userId, onListCreated, open: externalOpen, onOpenChange, albumIdToAdd, albumMeta }: CreateListDialogProps) => {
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
      // Resolve album ID if we have albumMeta (Apple Music ID needs to be converted to DB UUID)
      let resolvedAlbumId = albumIdToAdd;
      if (albumMeta && albumIdToAdd) {
        // Check if album exists
        const { data: existing } = await supabase
          .from("albums")
          .select("id")
          .eq("apple_music_id", albumMeta.appleId)
          .maybeSingle();

        if (existing) {
          resolvedAlbumId = existing.id;
        } else {
          // Create the album
          const { data: slug } = await supabase.rpc('generate_album_slug', {
            artist_name: albumMeta.artistName,
            album_title: albumMeta.albumTitle
          });

          const { data: newAlbum, error: albumError } = await supabase
            .from("albums")
            .insert({
              apple_music_id: albumMeta.appleId,
              artist_name: albumMeta.artistName,
              album_title: albumMeta.albumTitle,
              year: albumMeta.year,
              artwork_url: albumMeta.artworkUrl,
              slug: slug || '',
            })
            .select("id")
            .single();

          if (albumError) throw albumError;
          resolvedAlbumId = newAlbum?.id;
        }
      }

      const { data, error } = await supabase.from("lists").insert({
        user_id: userId,
        title: title.trim(),
      }).select('id').single();

      if (error) throw error;

      // Add album to list if provided
      if (resolvedAlbumId && data?.id) {
        await supabase.from("list_items").insert({
          list_id: data.id,
          album_id: resolvedAlbumId,
          position: 0,
        });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "list_add",
          album_id: resolvedAlbumId,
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
