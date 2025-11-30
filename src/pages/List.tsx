import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { z } from "zod";

const listTitleSchema = z.string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(100, "Title must be less than 100 characters");

interface List {
  id: string;
  title: string;
  user_id: string;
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
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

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
        .select("*")
        .eq("id", id)
        .single();

      if (listError) throw listError;
      setList(listData);

      // Load list items with albums
      const { data: itemsData, error: itemsError } = await supabase
        .from("list_items")
        .select("albums(*)")
        .eq("list_id", id);

      if (!itemsError && itemsData) {
        setAlbums(itemsData.map((item: any) => item.albums).filter(Boolean));
      }
    } catch (error) {
      console.error("Error loading list:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTitleClick = () => {
    if (currentUserId === list?.user_id) {
      setEditedTitle(list.title);
      setIsEditing(true);
    }
  };

  const handleTitleSave = async () => {
    if (!list || !currentUserId || currentUserId !== list.user_id) return;

    try {
      const validatedTitle = listTitleSchema.parse(editedTitle);
      
      setIsSaving(true);
      const { error } = await supabase
        .from("lists")
        .update({ title: validatedTitle })
        .eq("id", list.id)
        .eq("user_id", currentUserId);

      if (error) throw error;

      setList({ ...list, title: validatedTitle });
      setIsEditing(false);
      toast.success("List renamed");
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        console.error("Error updating list:", error);
        toast.error("Failed to rename list");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleTitleSave();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setEditedTitle("");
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

  return (
    <div className="p-8">
      <div className="mb-8">
        {isEditing ? (
          <Input
            value={editedTitle}
            onChange={(e) => setEditedTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={handleTitleKeyDown}
            disabled={isSaving}
            autoFocus
            className="text-2xl font-bold max-w-md"
          />
        ) : (
          <h1 
            className={`text-2xl font-bold ${currentUserId === list.user_id ? 'cursor-pointer hover:text-muted-foreground transition-colors' : ''}`}
            onClick={handleTitleClick}
          >
            {list.title}
          </h1>
        )}
      </div>

      <AlbumGrid 
        albums={albums}
        onAlbumClick={(albumId) => navigate(`/album/${albumId}`)}
      />
    </div>
  );
};

export default List;
