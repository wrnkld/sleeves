import { GRID_CLASSES } from "@/lib/grid-classes";
import ListTile from "./ListTile";

interface List {
  id: string;
  slug?: string;
  title: string;
  artwork_url?: string | null;
  album_count?: number;
  profiles?: { username: string };
}

interface ListGridProps {
  lists: List[];
  showOwner?: boolean;
  onListClick?: (listId: string, e: React.MouseEvent) => void;
  emptyMessage?: string;
}

const ListGrid = ({ lists, showOwner = false, onListClick, emptyMessage = "No lists found" }: ListGridProps) => {
  if (lists.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={GRID_CLASSES}>
      {lists.map((list, index) => (
        <div
          key={list.id}
          className="opacity-0 animate-fade-in-up"
          style={{ animationDelay: `${index * 50}ms` }}
        >
          <ListTile
            id={list.id}
            slug={list.slug}
            title={list.title}
            artworkUrl={list.artwork_url}
            albumCount={list.album_count}
            ownerUsername={showOwner ? list.profiles?.username : undefined}
            onClick={onListClick ? (e) => onListClick(list.id, e) : undefined}
          />
        </div>
      ))}
    </div>
  );
};

export default ListGrid;
