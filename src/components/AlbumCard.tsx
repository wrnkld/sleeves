import { Music } from "lucide-react";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  coverUrl?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const AlbumCard = ({ id, title, artistName, year, coverUrl, href, onClick }: AlbumCardProps) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Allow Ctrl+click / Cmd+click to open in new tab naturally
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  return (
    <a 
      href={href || "#"}
      onClick={handleClick}
      className="block cursor-pointer hover:bg-accent transition-colors duration-300 ease-in-out overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
    >
      <div className="max-w-40 mx-auto">
        <div className="aspect-square bg-muted mb-3">
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt={`${title} by ${artistName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Music size={48} />
          </div>
        )}
        </div>
        <div className="space-y-1 text-center">
          <p className="text-xs md:text-sm text-muted-foreground truncate">{artistName}</p>
          <p className="text-sm md:text-base font-medium truncate">{title}</p>
          <p className="text-xs md:text-sm text-muted-foreground">{year || '—'}</p>
        </div>
      </div>
    </a>
  );
};

export default AlbumCard;
