import AlbumCard from "./AlbumCard";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

interface AlbumGridProps {
  albums: Album[];
  onAlbumClick?: (albumId: string) => void;
}

const AlbumGrid = ({ albums, onAlbumClick }: AlbumGridProps) => {
  if (albums.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        No albums found
      </div>
    );
  }

  return (
    <div className="border border-border overflow-hidden">
      <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: 0, margin: 0, padding: 0 }}>
        {albums.map((album) => (
          <AlbumCard
            key={album.id}
            id={album.id}
            title={album.album_title}
            artistName={album.artist_name}
            year={album.year || undefined}
            coverUrl={album.artwork_url || undefined}
            onClick={() => onAlbumClick?.(album.id)}
          />
        ))}
      </div>
    </div>
  );
};

export default AlbumGrid;
