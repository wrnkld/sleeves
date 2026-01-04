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
  /** User ID for list dropdown */
  userId?: string;
  /** Map of display IDs to database IDs (for Apple Music albums) */
  dbAlbumIdMap?: Map<string, string>;
  /** Called when an album is removed from a list */
  onAlbumRemovedFromList?: (listId: string, albumId: string) => void;
  /** Optional callback to resolve the database album ID (for Apple Music albums that may not be saved yet) */
  getDbAlbumId?: (appleId: string) => Promise<string | null>;
}

const AlbumGrid = ({
  albums,
  onAlbumClick,
  emptyMessage = "No albums found",
  showQuickActions = false,
  albumStatuses = [],
  onToggleFavorite,
  onToggleCurrent,
  userId,
  dbAlbumIdMap,
  onAlbumRemovedFromList,
  getDbAlbumId,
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
        const dbAlbumId = dbAlbumIdMap?.get(album.id) || album.id;
        return (
          <AlbumCard
            key={album.id}
            id={album.id}
            title={album.album_title}
            artistName={album.artist_name}
            year={album.year || undefined}
            coverUrl={album.artwork_url || undefined}
            href={(() => {
              if (!album.slug) return undefined;
              const includeAid = !!album.apple_music_id && album.id === album.apple_music_id;
              return `/album/${album.slug}${includeAid ? `?aid=${encodeURIComponent(album.apple_music_id!)}` : ""}`;
            })()}
            onClick={(e) => onAlbumClick?.(album.slug || album.id, e)}
            showQuickActions={showQuickActions}
            isFavorite={status?.isFavorite ?? false}
            isCurrent={status?.isCurrent ?? false}
            onToggleFavorite={onToggleFavorite}
            onToggleCurrent={onToggleCurrent}
            dbAlbumId={dbAlbumId}
            userId={userId}
            onAlbumRemovedFromList={onAlbumRemovedFromList}
            getDbAlbumId={getDbAlbumId}
          />
        );
      })}
    </div>
  );
};

export default AlbumGrid;
