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
    <button
      type="button"
      onClick={onClick}
      className="w-full h-full flex flex-col items-center justify-center p-10 md:p-12 text-center bg-transparent hover:bg-accent/60 transition-colors"
    >
      <div className="w-40 md:w-48 aspect-square mb-6 bg-muted">
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt={`${title} by ${artistName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            No cover
          </div>
        )}
      </div>
      
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">{artistName}</p>
        <p className="text-base font-semibold">{title}</p>
        {year && <p className="text-xs text-muted-foreground">{year}</p>}
      </div>
    </button>
  );
};

export default AlbumCard;
