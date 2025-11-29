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
      className="cursor-pointer hover:bg-accent transition-colors bg-background"
      style={{
        borderRight: '1px solid hsl(var(--border))',
        borderBottom: '1px solid hsl(var(--border))',
        marginRight: '-1px',
        marginBottom: '-1px',
      }}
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
    </div>
  );
};

export default AlbumCard;
