import { Card } from "@/components/ui/card";
import { Music } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  coverUrl?: string;
  onClick?: () => void;
}

const AlbumCard = ({ id, title, artistName, year, coverUrl, onClick }: AlbumCardProps) => {
  const navigate = useNavigate();

  const handleYearClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (year) {
      navigate(`/search?q=${year}`);
    }
  };

  return (
    <div 
      className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border-r border-b border-border py-16 px-10 shadow-none"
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
            <Music size={48} />
          </div>
        )}
      </div>
      <div className="space-y-1 text-center">
        <p className="text-sm text-muted-foreground truncate">{artistName}</p>
        <p className="font-medium truncate">{title}</p>
        <p 
          className={`text-sm text-muted-foreground ${year ? 'cursor-pointer hover:underline' : ''}`}
          onClick={handleYearClick}
        >
          {year || '—'}
        </p>
      </div>
    </div>
  );
};

export default AlbumCard;
