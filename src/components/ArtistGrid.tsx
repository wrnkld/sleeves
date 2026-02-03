import ArtistTile from "./ArtistTile";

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

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-0">
      {artists.map((artist, index) => (
        <div key={artist.id} className={`animate-fade-in-up opacity-0 stagger-${(index % 8) + 1}`}>
          <ArtistTile
            id={artist.id}
            name={artist.name}
            genre={artist.genre}
            albumCount={artist.albumCount}
            artworkUrl={artist.artworkUrl}
            slug={artist.slug}
            onClick={onArtistClick}
          />
        </div>
      ))}
    </div>
  );
};

export default ArtistGrid;
