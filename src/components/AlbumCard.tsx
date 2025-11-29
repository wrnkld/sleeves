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
      className="cursor-pointer hover:bg-accent transition-colors overflow-hidden border"
      onClick={onClick}
    >
      <div className="py-16 px-10 flex flex-col items-center text-center space-y-2">
        <div className="w-full aspect-square bg-muted mb-4">
          {coverUrl ? (
            <img 
              src={coverUrl} 
              alt={`${title} by ${artistName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm text-muted-foreground">
              No cover
            </div>
          )}
        </div>
        <p className="text-sm text-muted-foreground w-full">{artistName}</p>
        <p className="font-medium w-full">{title}</p>
        <p className="text-sm text-muted-foreground w-full">{year || '—'}</p>
      </div>
    </Card>
  );
};

export default AlbumCard;
