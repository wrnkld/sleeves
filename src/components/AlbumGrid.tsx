import AlbumTile from "./AlbumTile";
import AlbumCard from "./AlbumCard";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number | null;
  artwork_url?: string | null;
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
  /** Enable quick action buttons on hover (uses AlbumCard) */
  showQuickActions?: boolean;
  /** Status map for albums (favorite/current state) */
  albumStatuses?: AlbumStatus[];
  /** Callback when favorite is toggled */
  onToggleFavorite?: (albumId: string) => Promise<boolean>;
  /** Callback when current is toggled */
  onToggleCurrent?: (albumId: string) => Promise<boolean>;
  /** User ID for list dropdown */
  userId?: string;
  /** Map of Apple Music IDs to database UUIDs (for display purposes, not used for resolution) */
  dbAlbumIdMap?: Map<string, string>;
  /** Called when an album is removed from a list */
  onAlbumRemovedFromList?: (listId: string, albumId: string) => void;
  /** Callback to resolve Apple Music ID → database UUID. Pass this for Apple Music album contexts. */
  getDbAlbumId?: (appleId: string) => Promise<string | null>;
  /** Show user avatar on tiles (for feed context) */
  showUser?: boolean;
  /** User info for each album (for feed context) - keyed by album id */
  userInfo?: Map<string, { username: string; avatarUrl?: string | null; userId: string }>;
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
  onAlbumRemovedFromList,
  getDbAlbumId,
  showUser = false,
  userInfo,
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

  // Use AlbumCard when quick actions are needed, otherwise use simpler AlbumTile
  const useCard = showQuickActions;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
      {albums.map((album, index) => {
        const status = getStatus(album.id);
        const user = userInfo?.get(album.id);

        if (useCard) {
          return (
            <div
              key={album.id}
              className="opacity-0 animate-fade-in-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <AlbumCard
                id={album.id}
                title={album.album_title}
                artistName={album.artist_name}
                year={album.year || undefined}
                coverUrl={album.artwork_url || undefined}
                slug={album.slug}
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
                userId={userId}
                onAlbumRemovedFromList={onAlbumRemovedFromList}
                getDbAlbumId={getDbAlbumId}
              />
            </div>
          );
        }

        // Only pass custom onClick if provided, otherwise let AlbumTile handle navigation
        const tileHref = (() => {
          if (album.slug) return `/album/${album.slug}`;
          if (album.apple_music_id) {
            return `/album/resolve?aid=${encodeURIComponent(album.apple_music_id)}`;
          }
          return undefined;
        })();

        return (
          <div
            key={album.id}
            className="opacity-0 animate-fade-in-up"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <AlbumTile
              albumId={album.id}
              albumTitle={album.album_title}
              artistName={album.artist_name}
              year={album.year}
              artworkUrl={album.artwork_url}
              slug={album.slug || album.id}
              onClick={onAlbumClick ? (e) => onAlbumClick(album.slug || album.id, e) : undefined}
              href={tileHref}
              showUser={showUser}
              username={user?.username}
              userAvatarUrl={user?.avatarUrl}
              userId={user?.userId}
            />
          </div>
        );
      })}
    </div>
  );
};

export default AlbumGrid;
