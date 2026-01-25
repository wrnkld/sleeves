import ListCard from "./ListCard";

interface List {
  id: string;
  title: string;
  artwork_url?: string | null;
  artwork_stack?: string[];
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
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {lists.map((list) => (
        <ListCard
          key={list.id}
          id={list.id}
          title={list.title}
          artworkUrl={list.artwork_url}
          artworkStack={list.artwork_stack}
          albumCount={list.album_count}
          ownerUsername={showOwner ? list.profiles?.username : undefined}
          href={`/list/${list.id}`}
          onClick={(e) => onListClick?.(list.id, e)}
        />
      ))}
    </div>
  );
};

export default ListGrid;
