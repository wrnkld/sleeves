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
      className="cursor-pointer hover:opacity-80 transition-opacity border-r border-b border-border"
      onClick={onClick}
    >
      <div className="py-16 px-10 flex flex-col items-center text-center space-y-2">
        <div className="w-40 h-40 bg-muted mb-4 flex-shrink-0">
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
    </div>
  );
};

export default AlbumCard;
