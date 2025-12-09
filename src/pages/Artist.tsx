import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { getArtistInfo, getArtistAlbums, AlbumSearchResult, ArtistInfo } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ArrowUpDown } from "lucide-react";

const Artist = () => {
  const { id: slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [albums, setAlbums] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortNewestFirst, setSortNewestFirst] = useState(true);
  const [appleId, setAppleId] = useState<string | null>(null);

  const sortedAlbums = useMemo(() => {
    return [...albums].sort((a, b) => {
      const yearA = a.year || 0;
      const yearB = b.year || 0;
      return sortNewestFirst ? yearB - yearA : yearA - yearB;
    });
  }, [albums, sortNewestFirst]);

  useEffect(() => {
    if (slug) {
      loadArtistBySlug();
    }
  }, [slug]);

  const loadArtistBySlug = async () => {
    if (!slug) return;
    
    setLoading(true);
    try {
      // Look up artist by slug
      const { data: artistRecord, error } = await supabase
        .from("artists")
        .select("apple_music_id, name")
        .eq("slug", slug)
        .maybeSingle();

      if (error || !artistRecord) {
        setArtist(null);
        setAlbums([]);
        setLoading(false);
        return;
      }

      setAppleId(artistRecord.apple_music_id);
      loadArtist(artistRecord.apple_music_id);
    } catch (error) {
      console.error("Error loading artist by slug:", error);
      setArtist(null);
      setAlbums([]);
      setLoading(false);
    }
  };

  const loadArtist = async (artistAppleId: string) => {
    try {
      const [artistInfo, artistAlbums] = await Promise.all([
        getArtistInfo(artistAppleId),
        getArtistAlbums(artistAppleId),
      ]);

      if (!artistInfo && artistAlbums.length === 0) {
        setArtist(null);
        setAlbums([]);
        toast({
          title: "Error",
          description: "Could not load artist. Please try again.",
          variant: "destructive",
        });
      } else {
        setArtist(artistInfo);
        setAlbums(artistAlbums);
      }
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

  const handleAlbumClick = async (albumId: string) => {
    const album = albums.find(a => a.appleId === albumId);
    if (!album) return;

    try {
      // Check if album already exists
      const { data: existing } = await supabase
        .from("albums")
        .select("slug")
        .eq("apple_music_id", album.appleId)
        .maybeSingle();

      if (existing) {
        navigate(`/album/${existing.slug}`);
        return;
      }

      // Generate slug
      const { data: slug } = await supabase.rpc('generate_album_slug', {
        artist_name: album.artistName,
        album_title: album.albumTitle
      });

      // Insert new album
      const { data, error } = await supabase
        .from("albums")
        .insert({
          apple_music_id: album.appleId,
          artist_name: album.artistName,
          album_title: album.albumTitle,
          year: album.year,
          artwork_url: album.artworkUrl,
          slug: slug || '',
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        navigate(`/album/${data.slug}`);
      }
    } catch (error) {
      console.error("Error saving album:", error);
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!artist) {
    return (
      <div className="py-8 text-center text-muted-foreground">Artist not found</div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-3xl font-bold text-center md:text-left">{artist.name}</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSortNewestFirst(!sortNewestFirst)}
          className="self-center md:self-auto"
        >
          <ArrowUpDown className="w-4 h-4 mr-2" />
          {sortNewestFirst ? "Newest first" : "Oldest first"}
        </Button>
      </div>

      <AlbumGrid
          albums={sortedAlbums.map(album => ({
            id: album.appleId,
            album_title: album.albumTitle,
            artist_name: album.artistName,
            year: album.year,
            artwork_url: album.artworkUrl,
          }))}
          onAlbumClick={handleAlbumClick}
      />
    </div>
  );
};

export default Artist;
