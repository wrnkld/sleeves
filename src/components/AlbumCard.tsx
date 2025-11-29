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
    <Card 
      className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border-border shadow-none"
      onClick={onClick}
    >
      <div className="aspect-square bg-muted">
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
      <div className="p-3 space-y-1">
        <p className="text-sm text-muted-foreground truncate">{artistName}</p>
        <p className="font-medium truncate">{title}</p>
        <p className="text-sm text-muted-foreground">{year || '—'}</p>
      </div>
    </Card>
  );
};

export default AlbumCard;
