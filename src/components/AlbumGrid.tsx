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

  // Group albums into rows based on screen size
  const groupIntoRows = (items: Album[], perRow: number) => {
    const rows = [];
    for (let i = 0; i < items.length; i += perRow) {
      rows.push(items.slice(i, i + perRow));
    }
    return rows;
  };

  const rows = groupIntoRows(albums, 4);

  return (
    <div className="border-collapse" style={{ display: 'table', borderCollapse: 'collapse', width: '100%' }}>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} style={{ display: 'table-row' }}>
          {row.map((album) => (
            <div key={album.id} style={{ display: 'table-cell', border: '1px solid hsl(var(--border))' }}>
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
