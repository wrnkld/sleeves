import AlbumCard from "./AlbumCard";
import AlbumContextMenu from "./AlbumContextMenu";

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
  onAlbumClick?: (slug: string) => void;
  emptyMessage?: string;
  onStatusChange?: () => void;
}

const AlbumGrid = ({ albums, onAlbumClick, emptyMessage = "No albums found", onStatusChange }: AlbumGridProps) => {
  if (albums.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {albums.map((album) => {
        // Check if this is a database album (has slug) or Apple Music album (no slug, id is appleId)
        const isDbAlbum = !!album.slug;
        
        return (
          <AlbumContextMenu
            key={album.id}
            albumId={isDbAlbum ? album.id : undefined}
            appleMusicData={!isDbAlbum ? {
              appleId: album.apple_music_id || album.id,
              artistName: album.artist_name,
              albumTitle: album.album_title,
              artworkUrl: album.artwork_url || "",
              year: album.year || 0,
            } : undefined}
            onStatusChange={onStatusChange}
          >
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
        );
      })}
    </div>
  );
};

export default AlbumGrid;
