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

interface AlbumStatus {
  albumId: string;
  isFavorite: boolean;
  isCurrent: boolean;
}

interface AlbumGridProps {
  albums: Album[];
  onAlbumClick?: (slug: string, e: React.MouseEvent) => void;
  emptyMessage?: string;
  /** Enable quick action buttons on hover */
  showQuickActions?: boolean;
  /** Status map for albums (favorite/current state) */
  albumStatuses?: AlbumStatus[];
  /** Callback when favorite is toggled */
  onToggleFavorite?: (albumId: string) => Promise<boolean>;
  /** Callback when current is toggled */
  onToggleCurrent?: (albumId: string) => Promise<boolean>;
  /** Callback when add to list is clicked */
  onAddToList?: (albumId: string) => void;
}

const AlbumGrid = ({
  albums,
  onAlbumClick,
  emptyMessage = "No albums found",
  showQuickActions = false,
  albumStatuses = [],
  onToggleFavorite,
  onToggleCurrent,
  onAddToList,
}: AlbumGridProps) => {
  if (albums.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        {emptyMessage}
      </div>
    );
  }

  const getStatus = (albumId: string) => {
    return albumStatuses.find(s => s.albumId === albumId);
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {albums.map((album) => {
        const status = getStatus(album.id);
        return (
          <AlbumCard
            key={album.id}
            id={album.id}
            title={album.album_title}
            artistName={album.artist_name}
            year={album.year || undefined}
            coverUrl={album.artwork_url || undefined}
            href={album.slug ? `/album/${album.slug}` : undefined}
            onClick={(e) => onAlbumClick?.(album.slug || album.id, e)}
            showQuickActions={showQuickActions}
            isFavorite={status?.isFavorite ?? false}
            isCurrent={status?.isCurrent ?? false}
            onToggleFavorite={onToggleFavorite}
            onToggleCurrent={onToggleCurrent}
            onAddToList={onAddToList}
          />
        );
      })}
    </div>
  );
};

export default AlbumGrid;
