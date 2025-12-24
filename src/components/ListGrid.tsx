import { useNavigate } from "react-router-dom";
import { Pencil } from "lucide-react";
import ListCard from "./ListCard";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

interface List {
  id: string;
  title: string;
  artwork_url?: string | null;
  album_count?: number;
  profiles?: { username: string };
}

interface ListGridProps {
  lists: List[];
  showOwner?: boolean;
  onListClick?: (listId: string) => void;
  emptyMessage?: string;
  isOwner?: boolean;
}

const ListGrid = ({ 
  lists, 
  showOwner = false, 
  onListClick, 
  emptyMessage = "No lists found",
  isOwner = false,
}: ListGridProps) => {
  const navigate = useNavigate();

  const handleEditClick = (listId: string) => {
    // Navigate to list detail page with edit=true param to auto-open edit modal
    navigate(`/list/${listId}?edit=true`);
  };

  if (lists.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {lists.map((list) => {
        if (isOwner) {
          return (
            <ContextMenu key={list.id}>
              <ContextMenuTrigger>
                <ListCard
                  id={list.id}
                  title={list.title}
                  artworkUrl={list.artwork_url}
                  albumCount={list.album_count}
                  ownerUsername={showOwner ? list.profiles?.username : undefined}
                  onClick={() => onListClick?.(list.id)}
                />
              </ContextMenuTrigger>
              <ContextMenuContent className="w-48">
                <ContextMenuItem
                  onClick={() => handleEditClick(list.id)}
                  className="cursor-pointer flex items-center"
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit list
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        }

        return (
          <ListCard
            key={list.id}
            id={list.id}
            title={list.title}
            artworkUrl={list.artwork_url}
            albumCount={list.album_count}
            ownerUsername={showOwner ? list.profiles?.username : undefined}
            onClick={() => onListClick?.(list.id)}
          />
        );
      })}
    </div>
  );
};

export default ListGrid;