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
      className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border-l-0 border-t-0 border-r border-b border-border shadow-none m-0"
      onClick={onClick}
    >
      <div className="p-6 flex flex-col items-center">
        <div className="w-3/4 aspect-square bg-muted mb-4">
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
        <div className="space-y-1 text-center w-full">
          <p className="text-sm text-muted-foreground truncate">{artistName}</p>
          <p className="font-medium truncate">{title}</p>
          <p className="text-sm text-muted-foreground">{year || '—'}</p>
        </div>
      </div>
    </Card>
  );
};

export default AlbumCard;
