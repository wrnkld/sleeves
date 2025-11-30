import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import ArtistGrid from "@/components/ArtistGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const Search = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [albumResults, setAlbumResults] = useState<AlbumSearchResult[]>([]);
  const [artistResults, setArtistResults] = useState<ArtistSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const query = searchParams.get("q") || "";

  useEffect(() => {
    if (query.trim()) {
      performSearch(query);
    } else {
      setAlbumResults([]);
      setArtistResults([]);
    }
  }, [query]);

  const performSearch = async (term: string) => {
    setLoading(true);
    try {
      const [albums, artists] = await Promise.all([
        searchAlbums(term),
        searchArtists(term),
      ]);
      setAlbumResults(albums);
      
      // Fetch albums for each artist to get artwork and count
      const { getArtistAlbums } = await import("@/lib/apple-music");
      const artistsWithDetails = await Promise.all(
        artists.map(async (artist) => {
          const artistAlbums = await getArtistAlbums(artist.artistId);
          return {
            ...artist,
            albumCount: artistAlbums.length,
            artworkUrl: artistAlbums[0]?.artworkUrl,
          };
        })
      );
      setArtistResults(artistsWithDetails as any);
    } catch (error) {
      console.error("Search error:", error);
      toast({
        title: "Search failed",
        description: "Could not perform search. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAlbumClick = async (albumId: string) => {
    const album = albumResults.find(a => a.appleId === albumId);
    if (!album) return;

    try {
      // Check if album already exists
      const { data: existing } = await supabase
        .from("albums")
        .select("id")
        .eq("apple_music_id", album.appleId)
        .maybeSingle();

      if (existing) {
        navigate(`/album/${existing.id}`);
        return;
      }

      // Insert new album
      const { data, error } = await supabase
        .from("albums")
        .insert({
          apple_music_id: album.appleId,
          artist_name: album.artistName,
          album_title: album.albumTitle,
          year: album.year,
          artwork_url: album.artworkUrl,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        navigate(`/album/${data.id}`);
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

  const handleArtistClick = (artistId: string) => {
    navigate(`/artist/${artistId}`);
  };

  if (!query.trim()) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6">Search</h1>
        <div className="text-center text-muted-foreground py-8">
          Search for albums you love
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Results for "{query}"</h1>

      <Tabs defaultValue="albums">
        <TabsList>
          <TabsTrigger value="albums">Albums</TabsTrigger>
          <TabsTrigger value="artists">Artists</TabsTrigger>
        </TabsList>

        <TabsContent value="albums" className="mt-6">
          {loading ? (
            <div className="text-center text-muted-foreground py-8">
              Searching...
            </div>
          ) : (
            <AlbumGrid
              albums={albumResults.map(album => ({
                id: album.appleId,
                album_title: album.albumTitle,
                artist_name: album.artistName,
                year: album.year,
                artwork_url: album.artworkUrl,
              }))}
              onAlbumClick={handleAlbumClick}
            />
          )}
        </TabsContent>

        <TabsContent value="artists" className="mt-6">
          {loading ? (
            <div className="text-center text-muted-foreground py-8">
              Searching...
            </div>
          ) : (
            <ArtistGrid
              artists={artistResults.map(artist => ({
                id: artist.artistId,
                name: artist.name,
                genre: artist.genre,
                albumCount: (artist as any).albumCount || 0,
                artworkUrl: (artist as any).artworkUrl,
              }))}
              onArtistClick={handleArtistClick}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Search;
