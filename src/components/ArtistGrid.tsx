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
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
      {artists.map((artist, index) => (
        <div
          key={artist.id}
          className="opacity-0 animate-fade-in-up"
          style={{ animationDelay: `${index * 50}ms` }}
        >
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
