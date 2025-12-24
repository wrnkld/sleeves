import { useState, useEffect } from "react";
import { Plus, Heart, Disc, BookmarkPlus, ListPlus, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AddToListDialog from "@/components/AddToListDialog";

interface AlbumCardActionsProps {
  albumId: string;
  onActionComplete?: () => void;
}

interface StatusState {
  isFavorite: boolean;
  isCurrent: boolean;
  isWant: boolean;
}

const AlbumCardActions = ({ albumId, onActionComplete }: AlbumCardActionsProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [state, setState] = useState<StatusState>({
    isFavorite: false,
    isCurrent: false,
    isWant: false,
  });
  const [loading, setLoading] = useState(false);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data.user?.id ?? null);
    };
    getUser();
  }, []);

  useEffect(() => {
    if (!albumId || !userId) return;

    const loadStatuses = async () => {
      const { data } = await supabase
        .from("statuses")
        .select("type")
        .eq("album_id", albumId)
        .eq("user_id", userId);

      if (data) {
        setState({
          isFavorite: data.some((s) => s.type === "favorite"),
          isCurrent: data.some((s) => s.type === "current"),
          isWant: data.some((s) => s.type === "want"),
        });
      }
    };

    loadStatuses();
  }, [albumId, userId]);

  const toggleStatus = async (type: "favorite" | "current" | "want", e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!userId) {
      toast.error("Please sign in");
      return;
    }

    setLoading(true);
    const key = type === "favorite" ? "isFavorite" : type === "current" ? "isCurrent" : "isWant";
    const isActive = state[key];

    try {
      if (isActive) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", type);

        setState((prev) => ({ ...prev, [key]: false }));
        toast.success(`Removed from ${type}`);
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: albumId,
          type,
        });

        await supabase.from("activities").insert({
          user_id: userId,
          type,
          album_id: albumId,
        });

        setState((prev) => ({ ...prev, [key]: true }));
        toast.success(`Added to ${type}`);
      }
      onActionComplete?.();
    } catch (error) {
      console.error(`Error toggling ${type}:`, error);
      toast.error("Could not update");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToList = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    setListDialogOpen(true);
  };

  const handleButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 z-10 bg-background/90 hover:bg-background shadow-md"
            onClick={handleButtonClick}
            disabled={loading}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 bg-popover z-50">
          <DropdownMenuItem
            onClick={(e) => toggleStatus("favorite", e as unknown as React.MouseEvent)}
            className="cursor-pointer"
          >
            <Heart className={`h-4 w-4 mr-2 ${state.isFavorite ? "fill-current text-red-500" : ""}`} />
            Favorite
            {state.isFavorite && <Check className="h-4 w-4 ml-auto" />}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={(e) => toggleStatus("current", e as unknown as React.MouseEvent)}
            className="cursor-pointer"
          >
            <Disc className={`h-4 w-4 mr-2 ${state.isCurrent ? "text-primary" : ""}`} />
            Currently Listening
            {state.isCurrent && <Check className="h-4 w-4 ml-auto" />}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={(e) => toggleStatus("want", e as unknown as React.MouseEvent)}
            className="cursor-pointer"
          >
            <BookmarkPlus className={`h-4 w-4 mr-2 ${state.isWant ? "text-primary" : ""}`} />
            Want to Listen
            {state.isWant && <Check className="h-4 w-4 ml-auto" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleAddToList} className="cursor-pointer">
            <ListPlus className="h-4 w-4 mr-2" />
            Add to List
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {userId && (
        <AddToListDialog
          albumId={albumId}
          userId={userId}
          open={listDialogOpen}
          onOpenChange={setListDialogOpen}
        />
      )}
    </>
  );
};

export default AlbumCardActions;
