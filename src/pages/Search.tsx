import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import AlbumCard from "@/components/AlbumCard";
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
      setArtistResults(artists);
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

  const handleAlbumClick = async (album: AlbumSearchResult) => {
    try {
      // Upsert album to database
      const { data, error } = await supabase
        .from("albums")
        .upsert(
          {
            apple_music_id: album.appleId,
            artist_name: album.artistName,
            album_title: album.albumTitle,
            year: album.year,
            artwork_url: album.artworkUrl,
          },
          {
            onConflict: "apple_music_id",
          }
        )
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
      <h1 className="text-2xl font-bold mb-6">Search Results</h1>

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
          ) : albumResults.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No albums found for "{query}"
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {albumResults.map((album) => (
                <AlbumCard
                  key={album.appleId}
                  id={album.appleId}
                  title={album.albumTitle}
                  artistName={album.artistName}
                  year={album.year}
                  coverUrl={album.artworkUrl}
                  onClick={() => handleAlbumClick(album)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="artists" className="mt-6">
          {loading ? (
            <div className="text-center text-muted-foreground py-8">
              Searching...
            </div>
          ) : artistResults.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No artists found for "{query}"
            </div>
          ) : (
            <div className="space-y-2">
              {artistResults.map((artist) => (
                <div
                  key={artist.artistId}
                  onClick={() => handleArtistClick(artist.artistId)}
                  className="p-4 border rounded-lg cursor-pointer hover:bg-accent transition-colors"
                >
                  <p className="font-bold">{artist.name}</p>
                  {artist.genre && (
                    <p className="text-sm text-muted-foreground">{artist.genre}</p>
                  )}
                  <p className="text-sm text-muted-foreground">Tap to view albums</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Search;
