import { useState, useEffect } from "react";
import { Heart, Headphones, ListPlus, Check, X } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import CreateListDialog from "@/components/CreateListDialog";

interface AlbumCardActionsProps {
  albumId: string;
  onActionComplete?: () => void;
  children: React.ReactNode;
  /** If provided, shows "Remove from list" instead of "Add to list" submenu */
  currentListId?: string;
  /** Whether user owns the current list (only relevant when currentListId is set) */
  isListOwner?: boolean;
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

const AlbumCardActions = ({ albumId, onActionComplete, children, currentListId, isListOwner }: AlbumCardActionsProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [state, setState] = useState<StatusState>({
    isFavorite: false,
    isCurrent: false,
  });
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);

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
      const { data: lists } = await supabase
        .from("lists")
        .select("id, title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (lists) {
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

  const toggleStatus = async (type: "favorite" | "current") => {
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
        const label = type === "favorite" ? "favorites" : "current";
        toast.success(`Removed from ${label}`);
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
        const label = type === "favorite" ? "favorites" : "current";
        toast.success(`Added to ${label}`);
      }
      onActionComplete?.();
    } catch (error) {
      console.error(`Error toggling ${type}:`, error);
      toast.error("Could not update");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateList = () => {
    setMenuOpen(false);
    setCreateListOpen(true);
  };

  const handleListCreated = () => {
    setCreateListOpen(false);
    onActionComplete?.();
  };

  const handleAddToList = async (listId: string) => {
    if (!userId) {
      toast.error("Please sign in");
      return;
    }

    setLoading(true);
    try {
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

  const handleRemoveFromList = async (listId: string) => {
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

  const handleToggleList = async (listId: string, containsAlbum: boolean | undefined) => {
    if (containsAlbum) {
      await handleRemoveFromList(listId);
    } else {
      await handleAddToList(listId);
    }
  };

  return (
    <>
      <ContextMenu onOpenChange={setMenuOpen}>
        {children}
        <ContextMenuContent className="w-56">
          <ContextMenuItem
            onClick={() => toggleStatus("favorite")}
            className="cursor-pointer flex items-center"
            disabled={loading}
          >
            <Heart className="h-4 w-4 mr-2 flex-shrink-0" />
            {state.isFavorite ? "Remove from favorites" : "Add to favorites"}
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() => toggleStatus("current")}
            className="cursor-pointer flex items-center"
            disabled={loading}
          >
            <Headphones className="h-4 w-4 mr-2 flex-shrink-0" />
            {state.isCurrent ? "Remove from current" : "Add to current"}
          </ContextMenuItem>
          {isListOwner && currentListId ? (
            <ContextMenuItem
              onClick={() => handleRemoveFromList(currentListId)}
              className="cursor-pointer flex items-center"
              disabled={loading}
            >
              <X className="h-4 w-4 mr-2 flex-shrink-0" />
              Remove from list
            </ContextMenuItem>
          ) : (
            <ContextMenuSub>
              <ContextMenuSubTrigger className="cursor-pointer">
                <ListPlus className="h-4 w-4 mr-2" />
                Add to list
              </ContextMenuSubTrigger>
              <ContextMenuSubContent className="w-56">
                <ContextMenuItem 
                  onClick={handleOpenCreateList}
                  className="cursor-pointer"
                >
                  New list
                </ContextMenuItem>
                {userLists.length > 0 && (
                  <>
                    <ContextMenuSeparator />
                    {userLists.map((list) => (
                      <ContextMenuItem
                        key={list.id}
                        onClick={() => handleToggleList(list.id, list.containsAlbum)}
                        className="cursor-pointer flex items-center justify-between"
                      >
                        <span className="truncate">{list.title}</span>
                        {list.containsAlbum && <Check className="h-4 w-4 ml-2 flex-shrink-0" />}
                      </ContextMenuItem>
                    ))}
                  </>
                )}
                {listsLoading && (
                  <ContextMenuItem disabled>Loading...</ContextMenuItem>
                )}
                {!listsLoading && userLists.length === 0 && (
                  <ContextMenuItem disabled>No lists yet.</ContextMenuItem>
                )}
              </ContextMenuSubContent>
            </ContextMenuSub>
          )}
        </ContextMenuContent>
      </ContextMenu>
      
      {userId && (
        <CreateListDialog
          userId={userId}
          albumIdToAdd={albumId}
          open={createListOpen}
          onOpenChange={setCreateListOpen}
          onListCreated={handleListCreated}
        />
      )}
    </>
  );
};

export default AlbumCardActions;