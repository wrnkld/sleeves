import { Music } from "lucide-react";

interface Artist {
  id: string;
  name: string;
  genre?: string;
  albumCount: number;
  artworkUrl?: string;
  slug?: string;
}

interface ArtistGridProps {
  artists: Artist[];
  onArtistClick?: (artistId: string, e: React.MouseEvent) => void;
}

const ArtistGrid = ({ artists, onArtistClick }: ArtistGridProps) => {
  if (artists.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        No artists found
      </div>
    );
  }

  const handleClick = (artist: Artist, e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onArtistClick?.(artist.id, e);
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {artists.map((artist) => (
        <a
          key={artist.id}
          href={artist.slug ? `/artist/${artist.slug}` : "#"}
          onClick={(e) => handleClick(artist, e)}
          className="block cursor-pointer hover:bg-hover-overlay transition-colors duration-500 ease-in-out rounded-none border border-border -mr-[1px] -mb-[1px] px-4 py-8 sm:px-6 sm:py-10 md:py-16 md:px-10 shadow-none gradient-border-grid hover:z-10 focus-within:z-10"
        >
          <div className="max-w-32 sm:max-w-36 md:max-w-40 mx-auto">
            <div className="aspect-square bg-muted mb-3">
              {artist.artworkUrl ? (
                <img 
                  src={artist.artworkUrl} 
                  alt={artist.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Music size={48} />
                </div>
              )}
            </div>
            <div className="space-y-1 text-center">
              <p className="text-xs md:text-sm text-muted-foreground truncate">{artist.genre || '—'}</p>
              <p className="text-sm md:text-base font-medium truncate">{artist.name}</p>
              <p className="text-xs md:text-sm text-muted-foreground">{artist.albumCount} {artist.albumCount === 1 ? 'album' : 'albums'}</p>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
};

export default ArtistGrid;
