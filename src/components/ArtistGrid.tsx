import ArtistCard from "./ArtistCard";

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
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {artists.map((artist) => (
        <ArtistCard
          key={artist.id}
          id={artist.id}
          name={artist.name}
          genre={artist.genre}
          albumCount={artist.albumCount}
          artworkUrl={artist.artworkUrl}
          href={artist.slug ? `/artist/${artist.slug}` : undefined}
          onClick={(e) => onArtistClick?.(artist.id, e)}
        />
      ))}
    </div>
  );
};

export default ArtistGrid;
