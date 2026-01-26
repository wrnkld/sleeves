import { Music } from "lucide-react";

interface AlbumArtworkCardProps {
  title: string;
  artistName: string;
  coverUrl?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const AlbumArtworkCard = ({
  title,
  artistName,
  coverUrl,
  href,
  onClick,
}: AlbumArtworkCardProps) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <a
      href={href || "#"}
      onClick={handleClick}
      className="relative block cursor-pointer bg-muted hover:bg-foreground/10 transition-colors duration-300 ease-in-out"
    >
      {/* Square aspect ratio container */}
      <div className="relative w-full pb-[100%]">
        {/* Centered artwork with padding */}
        <div className="absolute inset-0 p-[16%]">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${title} by ${artistName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted">
              <Music size={48} />
            </div>
          )}
        </div>
      </div>
    </a>
  );
};

export default AlbumArtworkCard;
