import ListTile from "./ListTile";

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
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
      {lists.map((list, index) => (
        <div
          key={list.id}
          className="opacity-0 animate-fade-in-up"
          style={{ animationDelay: `${index * 50}ms` }}
        >
          <ListTile
            id={list.id}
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
