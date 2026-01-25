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
      className="group relative cursor-pointer bg-muted hover:bg-foreground/10 transition-colors duration-300 ease-in-out"
    >
      {/* Force square aspect ratio */}
      <div className="w-full pb-[100%] relative">
        {/* Absolutely positioned content to fill the square */}
        <div className="absolute inset-0 flex items-center justify-center p-[16%]">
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
      </div>
    </div>
  );
};

export default AlbumCard;
