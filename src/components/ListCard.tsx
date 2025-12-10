import { Link } from "react-router-dom";
import { Music } from "lucide-react";

interface ListCardProps {
  id: string;
  title: string;
  artworkUrl?: string | null;
  albumCount?: number;
  ownerUsername?: string;
  href?: string;
  onClick?: () => void;
}

const ListCard = ({ id, title, artworkUrl, albumCount = 0, ownerUsername, href, onClick }: ListCardProps) => {
  const content = (
    <>
      <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
        {artworkUrl ? (
          <img
            src={artworkUrl}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Music size={48} />
          </div>
        )}
      </div>
      <div className="space-y-1 text-center">
        <p className="text-sm md:text-base font-medium truncate">{title}</p>
        <p className="text-xs md:text-sm text-muted-foreground">
          {albumCount} {albumCount === 1 ? 'album' : 'albums'}
        </p>
        {ownerUsername && (
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            by {ownerUsername}
          </p>
        )}
      </div>
    </>
  );

  const className = "block border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent transition-colors py-4 px-3 md:py-16 md:px-10";

  if (href) {
    return (
      <Link to={href} className={className} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <div onClick={onClick} className={className}>
      {content}
    </div>
  );
};

export default ListCard;
