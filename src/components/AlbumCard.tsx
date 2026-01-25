import { useState, useEffect } from "react";
import { Music } from "lucide-react";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  footer?: React.ReactNode;
  coverUrl?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const AlbumCard = ({
  id,
  title,
  artistName,
  year,
  footer,
  coverUrl,
  onClick,
}: AlbumCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (onClick) {
      onClick(e);
    }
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
          {/* Album artwork with shadow */}
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${title} by ${artistName}`}
              className="w-full h-full object-cover shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-background text-muted-foreground shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
              <Music size={48} />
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
            <p className="text-xs sm:text-sm text-white/80 truncate">{artistName}</p>
            <p className="text-sm sm:text-base font-medium text-white truncate">{title}</p>
            <p className="text-xs sm:text-sm text-white/60">{year || "—"}</p>
            {footer && <div className="pt-1 text-white/80">{footer}</div>}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AlbumCard;
