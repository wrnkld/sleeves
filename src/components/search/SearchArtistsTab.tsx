import type { ArtistSearchResult } from "@/lib/apple-music";
import { generateClientArtistSlug } from "@/lib/album-utils";
import ArtistGrid from "@/components/ArtistGrid";
import FullScreenLoader from "@/components/FullScreenLoader";

interface Props {
  loading: boolean;
  showSearchLoader: boolean;
  artistResults: ArtistSearchResult[];
  onArtistClick: (artistId: string, e: React.MouseEvent) => void;
}

export default function SearchArtistsTab({ loading, showSearchLoader, artistResults, onArtistClick }: Props) {
  if (loading) {
    return showSearchLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  return (
    <ArtistGrid
      artists={artistResults.map((artist) => ({
        id: artist.artistId,
        name: artist.name,
        genre: artist.genre,
        albumCount: artist.albumCount || 0,
        artworkUrl: artist.artworkUrl,
        slug: generateClientArtistSlug(artist.name),
      }))}
      onArtistClick={onArtistClick}
    />
  );
}
