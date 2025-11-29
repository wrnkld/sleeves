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
    <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid hsl(var(--border))' }}>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((album) => (
              <td key={album.id} style={{ border: '1px solid hsl(var(--border))', padding: 0, margin: 0, width: '25%' }}>
                <AlbumCard
                  id={album.id}
                  title={album.album_title}
                  artistName={album.artist_name}
                  year={album.year || undefined}
                  coverUrl={album.artwork_url || undefined}
                  onClick={() => onAlbumClick?.(album.id)}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default AlbumGrid;
