import AlbumCard from "./AlbumCard";
import AlbumContextMenu from "./AlbumContextMenu";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug?: string;
}

interface AlbumGridProps {
  albums: Album[];
  onAlbumClick?: (slug: string) => void;
  emptyMessage?: string;
}

const AlbumGrid = ({ albums, onAlbumClick, emptyMessage = "No albums found" }: AlbumGridProps) => {
  if (albums.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {albums.map((album) => (
        <AlbumContextMenu key={album.id} albumId={album.id}>
          <div>
            <AlbumCard
              id={album.id}
              title={album.album_title}
              artistName={album.artist_name}
              year={album.year || undefined}
              coverUrl={album.artwork_url || undefined}
              onClick={() => onAlbumClick?.(album.slug || album.id)}
            />
          </div>
        </AlbumContextMenu>
      ))}
    </div>
  );
};

export default AlbumGrid;
