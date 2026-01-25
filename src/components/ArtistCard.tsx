import { Music } from "lucide-react";

interface ArtistCardProps {
  id: string;
  name: string;
  genre?: string;
  albumCount: number;
  artworkUrl?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const ArtistCard = ({
  id,
  name,
  genre,
  albumCount,
  artworkUrl,
  href,
  onClick,
}: ArtistCardProps) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  return (
    <a
      href={href || "#"}
      onClick={handleClick}
      className="block cursor-pointer hover:bg-hover-overlay transition-colors duration-500 ease-in-out rounded-none border border-border -mr-[1px] -mb-[1px] px-4 py-8 sm:px-6 sm:py-10 md:py-16 md:px-10 shadow-none gradient-border-grid hover:z-10 focus-within:z-10"
    >
      <div className="max-w-32 sm:max-w-36 md:max-w-40 mx-auto">
        <div className="aspect-square bg-muted mb-3">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <Music size={48} />
            </div>
          )}
        </div>
        <div className="space-y-1 text-center">
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {genre || "—"}
          </p>
          <p className="text-sm md:text-base font-medium truncate">{name}</p>
          <p className="text-xs md:text-sm text-muted-foreground">
            {albumCount} {albumCount === 1 ? "album" : "albums"}
          </p>
        </div>
      </div>
    </a>
  );
};

export default ArtistCard;
