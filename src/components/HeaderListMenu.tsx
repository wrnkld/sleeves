import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ListPlus, Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { listTitleSchema, validateInput, isValidationError } from "@/lib/validation";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderListMenuProps {
  userId: string;
  className?: string;
}

type UserList = { id: string; title: string };

/**
 * Global header list menu.
 * Replaces the old CreateListDialog modal with an inline dropdown menu.
 */
const HeaderListMenu = ({ userId, className }: HeaderListMenuProps) => {
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<UserList[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const loadLists = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("lists")
        .select("id, title")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setLists(data ?? []);
    } catch (e) {
      console.error("Error loading lists:", e);
      toast.error("Failed to load lists");
      setLists([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = async () => {
    const titleResult = validateInput(listTitleSchema, newListTitle);
    if (isValidationError(titleResult)) {
      toast.error(titleResult.error);
      return;
    }

    setIsCreating(true);
    try {
      const { data, error } = await supabase
        .from("lists")
        .insert({ user_id: userId, title: titleResult.data })
        .select("id")
        .single();

      if (error) throw error;

      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_create",
        list_id: data.id,
      });

      setNewListTitle("");
      setOpen(false);
      navigate(`/list/${data.id}`);
    } catch (e) {
      console.error("Error creating list:", e);
      toast.error("Failed to create list");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) loadLists();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={className ?? "h-8 w-8"}>
          <ListPlus className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 z-50 bg-popover text-popover-foreground border border-border shadow-md"
      >
        {isLoading ? (
          <DropdownMenuItem disabled className="flex items-center justify-center">
            <Loader2 className="w-4 h-4 animate-spin" />
          </DropdownMenuItem>
        ) : lists.length === 0 ? (
          <DropdownMenuItem disabled>No lists yet</DropdownMenuItem>
        ) : (
          lists.map((l) => (
            <DropdownMenuItem
              key={l.id}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                navigate(`/list/${l.id}`);
              }}
              className="flex items-center justify-between"
            >
              <span>{l.title}</span>
              <Check className="w-4 h-4 text-muted-foreground opacity-0" />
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
                handleCreate();
              }
            }}
            disabled={isCreating}
          />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default HeaderListMenu;
