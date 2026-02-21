import type { AlbumSearchResult } from "@/lib/apple-music";
import { generateClientAlbumSlug } from "@/lib/album-utils";
import AlbumGrid from "@/components/AlbumGrid";
import FullScreenLoader from "@/components/FullScreenLoader";

interface Props {
  loading: boolean;
  showSearchLoader: boolean;
  albumResults: AlbumSearchResult[];
}

export default function SearchAlbumsTab({ loading, showSearchLoader, albumResults }: Props) {
  if (loading) {
    return showSearchLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  return (
    <AlbumGrid
      albums={albumResults.map((album) => ({
        id: album.appleId,
        album_title: album.albumTitle,
        artist_name: album.artistName,
        year: album.year,
        artwork_url: album.artworkUrl,
        slug: generateClientAlbumSlug(album.artistName, album.albumTitle),
      }))}
      emptyMessage="No albums found"
    />
  );
}
