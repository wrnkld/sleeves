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

  // Split into rows of 4
  const rows: Album[][] = [];
  for (let i = 0; i < albums.length; i += 4) {
    rows.push(albums.slice(i, i + 4));
  }

  return (
    <div style={{ borderCollapse: 'collapse', width: '100%' }}>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} style={{ display: 'flex', width: '100%' }}>
          {row.map((album) => (
            <div key={album.id} style={{ flex: '1 1 25%', minWidth: 0 }}>
              <AlbumCard
                id={album.id}
                title={album.album_title}
                artistName={album.artist_name}
                year={album.year || undefined}
                coverUrl={album.artwork_url || undefined}
                onClick={() => onAlbumClick?.(album.id)}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default AlbumGrid;
