import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, AlbumSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import AlbumCard from "@/components/AlbumCard";
import { useToast } from "@/hooks/use-toast";

const Search = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [results, setResults] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const query = searchParams.get("q") || "";

  useEffect(() => {
    if (query.trim()) {
      performSearch(query);
    } else {
      setResults([]);
    }
  }, [query]);

  const performSearch = async (term: string) => {
    setLoading(true);
    try {
      const searchResults = await searchAlbums(term);
      setResults(searchResults);
    } catch (error) {
      console.error("Search error:", error);
      toast({
        title: "Search failed",
        description: "Could not search albums. Please try again.",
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

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Search Albums</h1>

      {!query.trim() ? (
        <div className="text-center text-muted-foreground py-8">
          Search for albums you love
        </div>
      ) : loading ? (
        <div className="text-center text-muted-foreground py-8">
          Searching...
        </div>
      ) : results.length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          No results found for "{query}"
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {results.map((album) => (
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
    </div>
  );
};

export default Search;
