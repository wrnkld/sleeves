import AlbumCard from "./AlbumCard";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug?: string;
  apple_music_id?: string;
}

interface AlbumGridProps {
  albums: Album[];
  onAlbumClick?: (album: Album, e: React.MouseEvent) => void;
  emptyMessage?: string;
}

const AlbumGrid = ({
  albums,
  onAlbumClick,
  emptyMessage = "No albums found",
}: AlbumGridProps) => {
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
        <AlbumCard
          key={album.id}
          id={album.id}
          title={album.album_title}
          artistName={album.artist_name}
          year={album.year || undefined}
          coverUrl={album.artwork_url || undefined}
          onClick={(e) => onAlbumClick?.(album, e)}
        />
      ))}
    </div>
  );
};

export default AlbumGrid;
