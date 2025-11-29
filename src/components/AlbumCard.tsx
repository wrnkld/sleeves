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
      className="cursor-pointer hover:bg-accent transition-colors bg-card text-card-foreground"
      style={{ 
        borderRight: '1px solid hsl(var(--border))',
        borderBottom: '1px solid hsl(var(--border))',
        borderTop: '1px solid hsl(var(--border))',
        borderLeft: '1px solid hsl(var(--border))',
        margin: 0,
        padding: 0
      }}
      onClick={onClick}
    >
      <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: '75%', aspectRatio: '1/1', backgroundColor: 'hsl(var(--muted))', marginBottom: '1rem' }}>
          {coverUrl ? (
            <img 
              src={coverUrl} 
              alt={`${title} by ${artistName}`}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'hsl(var(--muted-foreground))' }}>
              No cover
            </div>
          )}
        </div>
        <div style={{ textAlign: 'center', width: '100%' }}>
          <p style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))', marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{artistName}</p>
          <p style={{ fontWeight: 500, marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</p>
          <p style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{year || '—'}</p>
        </div>
      </div>
    </div>
  );
};

export default AlbumCard;
