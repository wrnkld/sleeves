import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListPlus } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { listTitleSchema, validateInput, isValidationError } from "@/lib/validation";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderListMenuProps {
  userId: string;
  className?: string;
}

/**
 * Global header list menu.
 * Simple dropdown with just a new list input.
 */
const HeaderListMenu = ({ userId, className }: HeaderListMenuProps) => {
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);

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
        .insert({ user_id: userId, title: titleResult.data, slug: "" })
        .select("id, slug")
        .single();

      if (error) throw error;

      await supabase.from("activities").insert({
        user_id: userId,
        type: "list_create",
        list_id: data.id,
      });

      setNewListTitle("");
      setOpen(false);
      navigate(`/list/${data.slug}`);
    } catch (e) {
      console.error("Error creating list:", e);
      toast.error("Failed to create list");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={className ?? "h-8 w-8"}>
          <ListPlus className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 z-50 bg-popover text-popover-foreground border border-border shadow-md"
      >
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
            autoFocus
          />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default HeaderListMenu;
