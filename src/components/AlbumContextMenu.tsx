import { useState, useEffect } from "react";
import { Heart, Headphones, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

interface AlbumContextMenuProps {
  children: React.ReactNode;
  albumId: string;
}

const AlbumContextMenu = ({ children, albumId }: AlbumContextMenuProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCurrent, setIsCurrent] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUser();
  }, []);

  const fetchStatuses = async () => {
    if (!userId || !albumId) return;

    const { data } = await supabase
      .from("statuses")
      .select("type")
      .eq("user_id", userId)
      .eq("album_id", albumId);

    if (data) {
      setIsFavorite(data.some(s => s.type === "favorite"));
      setIsCurrent(data.some(s => s.type === "current"));
    }
  };

  const toggleFavorite = async () => {
    if (!userId) {
      toast.error("Sign in to add favorites");
      return;
    }

    try {
      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "favorite");
        
        setIsFavorite(false);
        toast.success("Removed from favorites");
      } else {
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: albumId,
            type: "favorite",
          });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "favorite",
          album_id: albumId,
        });
        
        setIsFavorite(true);
        toast.success("Added to favorites");
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Could not update");
    }
  };

  const toggleCurrent = async () => {
    if (!userId) {
      toast.error("Sign in to add to current");
      return;
    }

    try {
      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "current");
        
        setIsCurrent(false);
        toast.success("Removed from current");
      } else {
        await supabase
          .from("statuses")
          .insert({
            user_id: userId,
            album_id: albumId,
            type: "current",
          });

        await supabase.from("activities").insert({
          user_id: userId,
          type: "current",
          album_id: albumId,
        });
        
        setIsCurrent(true);
        toast.success("Added to current");
      }
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Could not update");
    }
  };

  return (
    <ContextMenu onOpenChange={(open) => open && fetchStatuses()}>
      <ContextMenuTrigger asChild>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={toggleFavorite} className="gap-2">
          <Heart className="h-4 w-4" />
          Favorite
          {isFavorite && <Check className="h-4 w-4 ml-auto" />}
        </ContextMenuItem>
        <ContextMenuItem onClick={toggleCurrent} className="gap-2">
          <Headphones className="h-4 w-4" />
          Current
          {isCurrent && <Check className="h-4 w-4 ml-auto" />}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};

export default AlbumContextMenu;
