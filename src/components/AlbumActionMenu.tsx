import { Heart, ListPlus, Headphones, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface UserList {
  id: string;
  title: string;
  containsAlbum: boolean;
}

interface AlbumActionMenuProps {
  isCurrent: boolean;
  isFavorite: boolean;
  isCurrentPending: boolean;
  isFavoritePending: boolean;
  isDisabled?: boolean;
  userLists: UserList[];
  align?: "center" | "end" | "start";
  onToggleCurrent: () => void;
  onToggleFavorite: () => void;
  onAddToList: (listId: string, containsAlbum: boolean) => void;
  onNewList: () => void;
}

const AlbumActionMenu = ({
  isCurrent,
  isFavorite,
  isCurrentPending,
  isFavoritePending,
  isDisabled,
  userLists,
  align = "end",
  onToggleCurrent,
  onToggleFavorite,
  onAddToList,
  onNewList,
}: AlbumActionMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button size="icon" className="h-9 w-9" disabled={isDisabled}>
        <ListPlus className="w-4 h-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align={align} className="w-56">
      <DropdownMenuItem onClick={onToggleCurrent} disabled={isCurrentPending} className="flex items-center justify-between">
        <span className="flex items-center gap-2"><Headphones className="w-4 h-4" />Currents</span>
        {isCurrent && <Check className="w-4 h-4 text-muted-foreground" />}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onToggleFavorite} disabled={isFavoritePending} className="flex items-center justify-between">
        <span className="flex items-center gap-2"><Heart className="w-4 h-4" />Favorites</span>
        {isFavorite && <Check className="w-4 h-4 text-muted-foreground" />}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onNewList}>New list...</DropdownMenuItem>
      {userLists.length > 0 && <DropdownMenuSeparator />}
      {userLists.map((list) => (
        <DropdownMenuItem key={list.id} onClick={() => onAddToList(list.id, list.containsAlbum)} className="flex items-center justify-between">
          <span>{list.title}</span>
          {list.containsAlbum && <Check className="w-4 h-4 text-muted-foreground" />}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export default AlbumActionMenu;
