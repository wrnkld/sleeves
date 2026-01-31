import { useNavigate } from "react-router-dom";
import { Music } from "lucide-react";

interface ProfileAlbumTileProps {
  albumId: string;
  albumTitle: string;
  artistName: string;
  year?: number | null;
  artworkUrl?: string | null;
  slug: string;
}

const ProfileAlbumTile = ({
  albumTitle,
  artistName,
  year,
  artworkUrl,
  slug,
}: ProfileAlbumTileProps) => {
  const navigate = useNavigate();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    navigate(`/album/${slug}`);
  };

  return (
    <a
      href={`/album/${slug}`}
      onClick={handleClick}
      className="block group"
    >
      {/* Grey square container with generous padding */}
      <div className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14 transition-colors duration-300 group-hover:bg-tile-surface/80">
        {/* Album artwork with shadow */}
        <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={`${albumTitle} by ${artistName}`}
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
      <div className="pt-3 px-1">
        <p className="text-sm font-medium truncate">{artistName}</p>
        <div className="flex items-baseline gap-1.5 text-sm text-muted-foreground">
          <span className="truncate min-w-0">{albumTitle}</span>
          {year && <span className="flex-shrink-0">· {year}</span>}
        </div>
      </div>
    </a>
  );
};

export default ProfileAlbumTile;
