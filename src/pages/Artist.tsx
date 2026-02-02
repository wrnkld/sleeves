import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { getArtistPage, AlbumSearchResult, ArtistInfo } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum, generateClientAlbumSlug } from "@/lib/album-utils";
import AlbumGrid from "@/components/AlbumGrid";
import { useToast } from "@/hooks/use-toast";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";

const Artist = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [albums, setAlbums] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Read sort order from URL, default to newest first
  const sortNewestFirst = searchParams.get("sort") !== "oldest";
  const showLoader = useStableLoading(loading);

  // Set document title
  useDocumentTitle(artist?.name || null);

  const sortedAlbums = useMemo(() => {
    return [...albums].sort((a, b) => {
      const yearA = a.year || 0;
      const yearB = b.year || 0;
      return sortNewestFirst ? yearB - yearA : yearA - yearB;
    });
  }, [albums, sortNewestFirst]);

  
  useEffect(() => {
    if (slug) {
      loadArtist();
    }
  }, [slug]);


  const loadArtist = async () => {
    if (!slug) return;

    setLoading(true);
    try {
      // Look up artist by slug to get apple_music_id
      const { data: artistRecord } = await supabase
        .from("artists")
        .select("apple_music_id, name")
        .eq("slug", slug)
        .maybeSingle();

      if (!artistRecord) {
        setArtist(null);
        setAlbums([]);
        setLoading(false);
        return;
      }

      // Render something immediately (name from DB) while we fetch Apple Music data.
      setArtist({ artistId: artistRecord.apple_music_id, name: artistRecord.name });

      const page = await getArtistPage(artistRecord.apple_music_id);
      const artistInfo = page.artist ?? { artistId: artistRecord.apple_music_id, name: artistRecord.name };

      setArtist(artistInfo);
      setAlbums(page.albums);
    } catch (error) {
      console.error("Error loading artist:", error);
      toast({
        title: "Error",
        description: "Could not load artist. The service may be temporarily unavailable.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAlbumClick = async (albumIdOrSlug: string, e: React.MouseEvent) => {
    // albumIdOrSlug could be the slug (from AlbumGrid) or the appleId
    // We need to find by appleId since that's what albums array uses
    const album = albums.find(a => a.appleId === albumIdOrSlug) || 
                  albums.find(a => generateClientAlbumSlug(a.artistName, a.albumTitle) === albumIdOrSlug);
    if (!album) return;

    await createOrNavigateToAlbum(album, navigate, (error) => {
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    });
  };

  if (loading && !artist) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!artist) {
    return (
      <div className="py-8 text-center text-muted-foreground">Artist not found</div>
    );
  }

  const albumGrid = (
    <AlbumGrid
      albums={sortedAlbums.map(album => ({
        id: album.appleId,
        album_title: album.albumTitle,
        artist_name: album.artistName,
        year: album.year,
        artwork_url: album.artworkUrl,
        apple_music_id: album.appleId,
        slug: generateClientAlbumSlug(album.artistName, album.albumTitle),
      }))}
      onAlbumClick={handleAlbumClick}
    />
  );

  const sortButton = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        if (sortNewestFirst) {
          next.set("sort", "oldest");
        } else {
          next.delete("sort");
        }
        return next;
      })}
    >
      {sortNewestFirst ? "Oldest first" : "Newest first"}
    </Button>
  );

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">{artist.name}</h1>
        {sortButton}
      </div>
      {loading ? (
        <div className="py-4 text-muted-foreground" aria-busy="true">
          Loading albums...
        </div>
      ) : (
        albumGrid
      )}
    </div>
  );
};

export default Artist;
