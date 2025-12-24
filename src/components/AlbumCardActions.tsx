import { useState, useEffect } from "react";
import { Plus, Heart, Headphones, ListPlus, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AlbumCardActionsProps {
  albumId: string;
  onActionComplete?: () => void;
}

interface StatusState {
  isFavorite: boolean;
  isCurrent: boolean;
}

interface UserList {
  id: string;
  title: string;
  containsAlbum?: boolean;
}

const AlbumCardActions = ({ albumId, onActionComplete }: AlbumCardActionsProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [state, setState] = useState<StatusState>({
    isFavorite: false,
    isCurrent: false,
  });
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [listsLoading, setListsLoading] = useState(false);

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
        });
      }
    };

    loadStatuses();
  }, [albumId, userId]);

  const loadUserLists = async () => {
    if (!userId) return;
    
    setListsLoading(true);
    try {
      // Get user's lists
      const { data: lists } = await supabase
        .from("lists")
        .select("id, title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (lists) {
        // Check which lists contain this album
        const { data: listItems } = await supabase
          .from("list_items")
          .select("list_id")
          .eq("album_id", albumId)
          .in("list_id", lists.map(l => l.id));

        const listIdsWithAlbum = new Set(listItems?.map(i => i.list_id) || []);

        setUserLists(lists.map(list => ({
          ...list,
          containsAlbum: listIdsWithAlbum.has(list.id)
        })));
      }
    } catch (error) {
      console.error("Error loading lists:", error);
    } finally {
      setListsLoading(false);
    }
  };

  useEffect(() => {
    if (menuOpen && userId) {
      loadUserLists();
    }
  }, [menuOpen, userId, albumId]);

  const toggleStatus = async (type: "favorite" | "current", e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!userId) {
      toast.error("Please sign in");
      return;
    }

    setLoading(true);
    const key = type === "favorite" ? "isFavorite" : "isCurrent";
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

  const handleCreateNewList = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!userId) {
      toast.error("Please sign in");
      return;
    }

    const listTitle = prompt("Enter list name:");
    if (!listTitle?.trim()) return;

    setLoading(true);
    try {
      const { data: newList, error: listError } = await supabase
        .from("lists")
        .insert({
          user_id: userId,
          title: listTitle.trim(),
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
      setMenuOpen(false);
      onActionComplete?.();
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToList = async (listId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!userId) {
      toast.error("Please sign in");
      return;
    }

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

      if (error) throw error;

      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_add",
        album_id: albumId,
        list_id: listId,
      });

      // Update local state
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, containsAlbum: true } : list
      ));

      toast.success("Added to list");
      setMenuOpen(false);
      onActionComplete?.();
    } catch (error) {
      console.error("Error adding to list:", error);
      toast.error("Failed to add to list");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFromList = async (listId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!userId) {
      toast.error("Please sign in");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from("list_items")
        .delete()
        .eq("list_id", listId)
        .eq("album_id", albumId);

      if (error) throw error;

      // Update local state
      setUserLists(prev => prev.map(list => 
        list.id === listId ? { ...list, containsAlbum: false } : list
      ));

      toast.success("Removed from list");
      setMenuOpen(false);
      onActionComplete?.();
    } catch (error) {
      console.error("Error removing from list:", error);
      toast.error("Failed to remove from list");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleList = async (listId: string, containsAlbum: boolean | undefined, e: React.MouseEvent) => {
    if (containsAlbum) {
      await handleRemoveFromList(listId, e);
    } else {
      await handleAddToList(listId, e);
    }
  };

  const handleButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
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
      <DropdownMenuContent align="end" className="w-56 bg-popover z-50">
        <DropdownMenuItem
          onClick={(e) => toggleStatus("favorite", e as unknown as React.MouseEvent)}
          className="cursor-pointer flex items-center justify-between"
        >
          <span className="flex items-center whitespace-nowrap">
            <Heart className="h-4 w-4 mr-2 flex-shrink-0" />
            {state.isFavorite ? "Remove from favorites" : "Add to favorites"}
          </span>
          {state.isFavorite && <Check className="h-4 w-4 ml-2 flex-shrink-0" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={(e) => toggleStatus("current", e as unknown as React.MouseEvent)}
          className="cursor-pointer flex items-center justify-between"
        >
          <span className="flex items-center whitespace-nowrap">
            <Headphones className="h-4 w-4 mr-2 flex-shrink-0" />
            {state.isCurrent ? "Remove from current" : "Add to current"}
          </span>
          {state.isCurrent && <Check className="h-4 w-4 ml-2 flex-shrink-0" />}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="cursor-pointer">
            <ListPlus className="h-4 w-4 mr-2" />
            Add to list
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56 bg-popover">
            <DropdownMenuItem 
              onClick={handleCreateNewList}
              className="cursor-pointer"
            >
              New list
            </DropdownMenuItem>
            {userLists.length > 0 && (
              <>
                <DropdownMenuSeparator />
                {userLists.map((list) => (
                  <DropdownMenuItem
                    key={list.id}
                    onClick={(e) => handleToggleList(list.id, list.containsAlbum, e as unknown as React.MouseEvent)}
                    className="cursor-pointer flex items-center justify-between"
                  >
                    <span className="truncate">{list.title}</span>
                    {list.containsAlbum && <Check className="h-4 w-4 ml-2 flex-shrink-0" />}
                  </DropdownMenuItem>
                ))}
              </>
            )}
            {listsLoading && (
              <DropdownMenuItem disabled>Loading...</DropdownMenuItem>
            )}
            {!listsLoading && userLists.length === 0 && (
              <DropdownMenuItem disabled>No lists yet</DropdownMenuItem>
            )}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default AlbumCardActions;
