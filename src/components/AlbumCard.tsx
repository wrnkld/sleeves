import { Card } from "@/components/ui/card";
import { Music } from "lucide-react";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  coverUrl?: string;
  onClick?: () => void;
}

const AlbumCard = ({ id, title, artistName, year, coverUrl, onClick }: AlbumCardProps) => {
  return (
    <div 
      className="cursor-pointer overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none transition-all duration-500 ease-out hover:bg-gradient-to-br hover:from-accent/50 hover:via-accent/30 hover:to-transparent"
      onClick={onClick}
    >
      <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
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
  );
};

export default AlbumCard;
