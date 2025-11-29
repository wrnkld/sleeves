import { Card } from "@/components/ui/card";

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
      className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border-0 border-r border-b border-border py-16 px-10 shadow-none"
      onClick={onClick}
    >
      <div className="w-40 h-40 bg-muted mx-auto mb-4">
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt={`${title} by ${artistName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            No cover
          </div>
        )}
      </div>
      <div className="space-y-1 text-center">
        <p className="text-sm text-muted-foreground truncate">{artistName}</p>
        <p className="font-medium truncate">{title}</p>
        <p className="text-sm text-muted-foreground">{year || '—'}</p>
      </div>
    </div>
  );
};

export default AlbumCard;
