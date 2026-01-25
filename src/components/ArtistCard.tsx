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
      className="group relative cursor-pointer bg-muted hover:bg-foreground/10 transition-colors duration-300 ease-in-out block"
    >
      {/* Force square aspect ratio */}
      <div className="w-full pb-[100%] relative">
        {/* Absolutely positioned content to fill the square */}
        <div className="absolute inset-0 flex items-center justify-center p-[16%]">
          {/* Artist artwork with shadow */}
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={name}
              className="w-full h-full object-cover shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-background text-muted-foreground shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
              <Music size={48} />
            </div>
          )}
        </div>
      </div>
    </a>
  );
};

export default ArtistCard;
