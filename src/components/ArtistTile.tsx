import { Music } from "lucide-react";

interface ArtistTileProps {
  id: string;
  name: string;
  genre?: string;
  albumCount: number;
  artworkUrl?: string;
  slug?: string;
  onClick?: (id: string, e: React.MouseEvent) => void;
}

const ArtistTile = ({
  id,
  name,
  genre,
  albumCount,
  artworkUrl,
  slug,
  onClick,
}: ArtistTileProps) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onClick?.(id, e);
  };

  return (
    <a
      href={slug ? `/artist/${slug}` : "#"}
      onClick={handleClick}
      className="block group"
    >
      {/* Grey square container with generous padding */}
      <div className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14 transition-colors duration-300 group-hover:bg-tile-surface/80">
        {/* Artist artwork with shadow */}
        <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-background flex items-center justify-center text-muted-foreground">
              <Music className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      {/* Metadata row below the tile - left aligned on two lines */}
      <div className="pt-3 pb-4 px-1">
        <p className="text-sm font-medium truncate">{name}</p>
        <p className="text-sm text-muted-foreground truncate">
          {albumCount > 0 ? `${albumCount} ${albumCount === 1 ? "album" : "albums"}` : ""}{albumCount > 0 && genre ? " · " : ""}{genre || (albumCount === 0 ? "Artist" : "")}
        </p>
      </div>
    </a>
  );
};

export default ArtistTile;
