import { useState } from "react";
import { ListPlus, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { listTitleSchema, validateInput, isValidationError } from "@/lib/validation";

interface UserList {
  id: string;
  title: string;
  containsAlbum: boolean;
}

interface ListDropdownProps {
  /** Album ID — either a DB UUID or Apple Music ID (if getDbAlbumId is provided) */
  albumId: string;
  userId: string;
  className?: string;
  onOpenChange?: (open: boolean) => void;
  /** Called when this album is removed from a list (passes listId and albumId) */
  onAlbumRemovedFromList?: (listId: string, albumId: string) => void;
  /** Optional callback to resolve Apple Music ID → database UUID. If provided, albumId is treated as an Apple Music ID. */
  getDbAlbumId?: (appleId: string) => Promise<string | null>;
}

/**
 * Dropdown menu for adding albums to lists.
 * Shows user's lists with checkmarks for lists that already contain the album.
 * Includes option to create a new list.
 */
const ListDropdown = ({ albumId, userId, className, onOpenChange, onAlbumRemovedFromList, getDbAlbumId }: ListDropdownProps) => {
  const [lists, setLists] = useState<UserList[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Resolved database ID for the album
  const [resolvedDbAlbumId, setResolvedDbAlbumId] = useState<string | null>(null);

  const loadLists = async () => {
    setIsLoading(true);
    
    // Resolve the database album ID if needed
    let dbId: string;
    if (getDbAlbumId) {
      const resolved = await getDbAlbumId(albumId);
      if (!resolved) {
        // Album couldn't be created/resolved — still show lists, just can't check membership
        setResolvedDbAlbumId(null);
        const { data: userLists } = await supabase
          .from("lists")
          .select("id, title")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });
        
        setLists((userLists || []).map(list => ({ ...list, containsAlbum: false })));
        setIsLoading(false);
        return;
      }
      dbId = resolved;
      setResolvedDbAlbumId(resolved);
    } else {
      // albumId is already a database UUID
      dbId = albumId;
      setResolvedDbAlbumId(albumId);
    }

    // Get user's lists
    const { data: userLists } = await supabase
      .from("lists")
      .select("id, title")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (!userLists) {
      setLists([]);
      setIsLoading(false);
      return;
    }

    // Check which lists contain this album
    const { data: listItems } = await supabase
      .from("list_items")
      .select("list_id")
      .eq("album_id", dbId)
      .in("list_id", userLists.map(l => l.id));

    const containingListIds = new Set(listItems?.map(li => li.list_id) || []);

    setLists(userLists.map(list => ({
      ...list,
      containsAlbum: containingListIds.has(list.id),
    })));
    setIsLoading(false);
  };

  const handleToggleList = async (listId: string, containsAlbum: boolean) => {
    const effectiveAlbumId = resolvedDbAlbumId;
    if (!effectiveAlbumId) {
      toast.error("Could not resolve album");
      return;
    }

    if (containsAlbum) {
      // Remove from list
      setLists(prev => prev.map(list =>
        list.id === listId ? { ...list, containsAlbum: false } : list
      ));

      try {
        const { error } = await supabase
          .from("list_items")
          .delete()
          .eq("list_id", listId)
          .eq("album_id", effectiveAlbumId);

        if (error) throw error;

        toast.success("Removed from list");
        onAlbumRemovedFromList?.(listId, effectiveAlbumId);
      } catch (error) {
        // Revert on error
        setLists(prev => prev.map(list =>
          list.id === listId ? { ...list, containsAlbum: true } : list
        ));
        console.error("Error removing from list:", error);
        toast.error("Failed to remove from list");
      }
    } else {
      // Add to list
      setLists(prev => prev.map(list =>
        list.id === listId ? { ...list, containsAlbum: true } : list
      ));

      try {
        // Get max position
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
          album_id: effectiveAlbumId,
          position: nextPosition,
        });

        if (error) {
          if (error.code === "23505") {
            toast.error("Album already in list");
          } else {
            throw error;
          }
        } else {
          await supabase.from("activities").insert({
            user_id: userId,
            type: "list_add",
            album_id: effectiveAlbumId,
            list_id: listId,
          });
          toast.success("Added to list");
        }
      } catch (error) {
        // Revert on error
        setLists(prev => prev.map(list =>
          list.id === listId ? { ...list, containsAlbum: false } : list
        ));
        console.error("Error adding to list:", error);
        toast.error("Failed to add to list");
      }
    }
  };

  const handleCreateList = async () => {
    const titleResult = validateInput(listTitleSchema, newListTitle);
    if (isValidationError(titleResult)) {
      toast.error(titleResult.error);
      return;
    }

    const effectiveAlbumId = resolvedDbAlbumId;
    if (!effectiveAlbumId) {
      toast.error("Could not resolve album");
      return;
    }

    setIsCreating(true);
    try {
      const { data, error } = await supabase.from("lists").insert({
        user_id: userId,
        title: titleResult.data,
        slug: "",
      }).select('id').single();

      if (error) throw error;

      // Log list creation activity
      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_create",
        list_id: data.id,
      });

      // Add the album to the new list
      const { error: itemError } = await supabase.from("list_items").insert({
        list_id: data.id,
        album_id: effectiveAlbumId,
        position: 0,
      });

      if (itemError) throw itemError;

      // Log list_add activity
      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_add",
        album_id: effectiveAlbumId,
        list_id: data.id,
      });

      toast.success("Added to new list");
      setNewListTitle("");
      loadLists();
    } catch (error) {
      console.error("Error creating list:", error);
      toast.error("Failed to create list");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <>
      <Tooltip>
        <DropdownMenu
          onOpenChange={(open) => {
            onOpenChange?.(open);
            if (open) loadLists();
          }}
        >
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className={className ?? ""}
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                <ListPlus className="w-4 h-4 flex-shrink-0" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-md z-50">
            {isLoading ? (
              <DropdownMenuItem disabled className="flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
              </DropdownMenuItem>
            ) : lists.length === 0 ? (
              <DropdownMenuItem disabled>
                No lists yet
              </DropdownMenuItem>
            ) : (
              lists.map((list) => (
                <DropdownMenuItem
                  key={list.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleList(list.id, list.containsAlbum);
                  }}
                  className="flex items-center justify-between"
                >
                  <span>{list.title}</span>
                  {list.containsAlbum && (
                    <Check className="w-4 h-4 text-muted-foreground" />
                  )}
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5">
              <input
                type="text"
                placeholder="New list..."
                value={newListTitle}
                onChange={(e) => setNewListTitle(e.target.value)}
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter" && newListTitle.trim() && !isCreating) {
                    e.preventDefault();
                    handleCreateList();
                  }
                }}
                disabled={isCreating}
              />
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        <TooltipContent>
          <p>Add to list</p>
        </TooltipContent>
      </Tooltip>
    </>
  );
};

export default ListDropdown;
