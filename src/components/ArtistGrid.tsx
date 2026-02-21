import { GRID_CLASSES } from "@/lib/grid-classes";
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
    <div className={GRID_CLASSES}>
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
