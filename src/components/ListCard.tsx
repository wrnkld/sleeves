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
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  return (
    <a
      href={href || "#"}
      onClick={handleClick}
      className="block cursor-pointer hover:bg-hover-overlay transition-colors duration-500 ease-in-out p-4 sm:p-5 md:p-6 bg-background border border-border -mr-[1px] -mb-[1px] gradient-border-grid hover:z-10 focus-within:z-10"
    >
      <div className="aspect-square bg-muted mb-3 shadow-lg">
        {artworkUrl ? (
          <img
            src={artworkUrl}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Disc size={48} />
          </div>
        )}
      </div>
      <div className="space-y-1 text-center">
        <p className="text-xs md:text-sm text-muted-foreground">
          {albumCount} {albumCount === 1 ? 'album' : 'albums'}
        </p>
        <p className="text-sm md:text-base font-medium truncate">{title}</p>
        {ownerUsername && (
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {ownerUsername}
          </p>
        )}
      </div>
    </a>
  );
};

export default ListCard;
