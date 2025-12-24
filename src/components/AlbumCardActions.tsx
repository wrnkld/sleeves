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
  /** Album metadata for creating album in DB if it doesn't exist (for search results) */
  albumMeta?: {
    appleId: string;
    artistName: string;
    albumTitle: string;
    year?: number;
    artworkUrl?: string;
  };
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

const AlbumCardActions = ({ albumId, onActionComplete, children, currentListId, isListOwner, albumMeta }: AlbumCardActionsProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [resolvedAlbumId, setResolvedAlbumId] = useState<string | null>(null);
  const [state, setState] = useState<StatusState>({
    isFavorite: false,
    isCurrent: false,
  });
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userLists, setUserLists] = useState<UserList[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);

  // Resolve albumId: if it's an Apple Music ID (albumMeta provided), get or create DB record
  const ensureAlbumInDb = async (): Promise<string | null> => {
    // If we already resolved it, return cached value
    if (resolvedAlbumId) return resolvedAlbumId;

    // If no albumMeta, assume albumId is already a UUID
    if (!albumMeta) {
      setResolvedAlbumId(albumId);
      return albumId;
    }

    try {
      // Check if album exists by Apple Music ID
      const { data: existing } = await supabase
        .from("albums")
        .select("id")
        .eq("apple_music_id", albumMeta.appleId)
        .maybeSingle();

      if (existing) {
        setResolvedAlbumId(existing.id);
        return existing.id;
      }

      // Create the album
      const { data: slug } = await supabase.rpc('generate_album_slug', {
        artist_name: albumMeta.artistName,
        album_title: albumMeta.albumTitle
      });

      const { data: newAlbum, error } = await supabase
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

      if (error) throw error;

      if (newAlbum) {
        setResolvedAlbumId(newAlbum.id);
        return newAlbum.id;
      }

      return null;
    } catch (error) {
      console.error("Error ensuring album in DB:", error);
      return null;
    }
  };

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
      const dbAlbumId = await ensureAlbumInDb();
      if (!dbAlbumId) {
        toast.error("Could not save album");
        return;
      }

      if (isActive) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", dbAlbumId)
          .eq("type", type);

        setState((prev) => ({ ...prev, [key]: false }));
        const label = type === "favorite" ? "favorites" : "current";
        toast.success(`Removed from ${label}`);
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: dbAlbumId,
          type,
        });

        await supabase.from("activities").insert({
          user_id: userId,
          type,
          album_id: dbAlbumId,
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
      const dbAlbumId = await ensureAlbumInDb();
      if (!dbAlbumId) {
        toast.error("Could not save album");
        return;
      }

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
        album_id: dbAlbumId,
        position: nextPosition,
      });

      if (error) throw error;

      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_add",
        album_id: dbAlbumId,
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
      const dbAlbumId = await ensureAlbumInDb();
      if (!dbAlbumId) {
        toast.error("Could not find album");
        return;
      }

      const { error } = await supabase
        .from("list_items")
        .delete()
        .eq("list_id", listId)
        .eq("album_id", dbAlbumId);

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
          albumMeta={albumMeta}
          open={createListOpen}
          onOpenChange={setCreateListOpen}
          onListCreated={handleListCreated}
        />
      )}
    </>
  );
};

export default AlbumCardActions;