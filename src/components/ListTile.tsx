import { useNavigate } from "react-router-dom";
import { ListPlus } from "lucide-react";

interface ListTileProps {
  id: string;
  title: string;
  artworkUrl?: string | null;
  albumCount?: number;
  ownerUsername?: string;
}

const ListTile = ({
  id,
  title,
  artworkUrl,
  albumCount = 0,
  ownerUsername,
}: ListTileProps) => {
  const navigate = useNavigate();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    navigate(`/list/${id}`);
  };

  return (
    <a
      href={`/list/${id}`}
      onClick={handleClick}
      className="block group"
    >
      {/* Grey square container with generous padding */}
      <div className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14 transition-colors duration-300 group-hover:bg-tile-surface/80">
        {/* List artwork with shadow */}
        <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-background flex items-center justify-center text-muted-foreground">
              <ListPlus className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      {/* Metadata row below the tile - left aligned on two lines */}
      <div className="pt-3 px-1">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-sm text-muted-foreground truncate">
          {albumCount} {albumCount === 1 ? "album" : "albums"} {ownerUsername ? `· ${ownerUsername}` : ""}
        </p>
      </div>
    </a>
  );
};

export default ListTile;
