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
    <div className="inline-grid grid-cols-2 md:grid-cols-4">
      {albums.map((album, index) => (
        <AlbumCard
          key={album.id}
          id={album.id}
          title={album.album_title}
          artistName={album.artist_name}
          year={album.year || undefined}
          coverUrl={album.artwork_url || undefined}
          onClick={() => onAlbumClick?.(album.id)}
          isFirstColumn={index % 2 === 0}
          isFirstRow={index < 2}
        />
      ))}
    </div>
  );
};

export default AlbumGrid;
