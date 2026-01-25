import { useState } from "react";
import { Disc } from "lucide-react";

interface ListCardProps {
  id: string;
  title: string;
  artworkUrl?: string | null;
  albumCount?: number;
  ownerUsername?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const ListCard = ({ id, title, artworkUrl, albumCount = 0, ownerUsername, href, onClick }: ListCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if ((e as any).metaKey || (e as any).ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick(e as unknown as React.MouseEvent);
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative cursor-pointer bg-muted"
    >
      {/* Force square aspect ratio */}
      <div className="w-full pb-[100%] relative">
        {/* Absolutely positioned content to fill the square */}
        <div className="absolute inset-0 flex items-center justify-center p-[12%]">
          {/* List artwork with shadow */}
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              className="w-full h-full object-cover shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-background text-muted-foreground shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
              <Disc size={48} />
            </div>
          )}
        </div>

        {/* Hover overlay with metadata */}
        <div
          className={`absolute inset-0 bg-black/65 flex flex-col items-center justify-center text-center transition-opacity duration-300 ease-in-out ${
            isHovered ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <div className="px-4 space-y-1 max-w-full">
            <p className="text-xs sm:text-sm text-white/70">
              {albumCount} {albumCount === 1 ? 'album' : 'albums'}
            </p>
            <p className="text-sm sm:text-base font-medium text-white truncate">{title}</p>
            {ownerUsername && (
              <p className="text-xs sm:text-sm text-white/70 truncate">{ownerUsername}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListCard;
