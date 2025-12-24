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
  onAlbumClick?: (slug: string) => void;
  emptyMessage?: string;
  onActionComplete?: () => void;
  currentListId?: string;
  isListOwner?: boolean;
  /** If true, album IDs are Apple Music IDs and need DB resolution for actions */
  isAppleMusicIds?: boolean;
}

const AlbumGrid = ({ albums, onAlbumClick, emptyMessage = "No albums yet.", onActionComplete, currentListId, isListOwner, isAppleMusicIds }: AlbumGridProps) => {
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
          onClick={() => onAlbumClick?.(album.slug || album.id)}
          onActionComplete={onActionComplete}
          currentListId={currentListId}
          isListOwner={isListOwner}
          isAppleMusicId={isAppleMusicIds}
        />
      ))}
    </div>
  );
};

export default AlbumGrid;