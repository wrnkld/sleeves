import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import AlbumGrid from "@/components/AlbumGrid";
import ArtistGrid from "@/components/ArtistGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Music } from "lucide-react";

interface ListResult {
  id: string;
  title: string;
  profiles: {
    username: string;
  };
  artwork_url?: string | null;
  album_count?: number;
}

const Search = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [albumResults, setAlbumResults] = useState<AlbumSearchResult[]>([]);
  const [artistResults, setArtistResults] = useState<ArtistSearchResult[]>([]);
  const [listResults, setListResults] = useState<ListResult[]>([]);
  const [loading, setLoading] = useState(false);
  const query = searchParams.get("q") || "";

  useEffect(() => {
    if (query.trim()) {
      performSearch(query);
    } else {
      setAlbumResults([]);
      setArtistResults([]);
      setListResults([]);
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
      
      // Use the album search results to get artwork and count per artist
      const artistsWithDetails = artists.map((artist) => {
        const artistAlbums = albums.filter(
          album => album.artistName.toLowerCase() === artist.name.toLowerCase()
        );
        return {
          ...artist,
          albumCount: artistAlbums.length,
          artworkUrl: artistAlbums[0]?.artworkUrl,
        };
      });

      // Deduplicate artists by name (case-insensitive), keeping the one with most albums
      const uniqueArtists = artistsWithDetails.reduce((acc, artist) => {
        const existingIndex = acc.findIndex(
          a => a.name.toLowerCase() === artist.name.toLowerCase()
        );
        if (existingIndex === -1) {
          acc.push(artist);
        } else if ((artist as any).albumCount > (acc[existingIndex] as any).albumCount) {
          acc[existingIndex] = artist;
        }
        return acc;
      }, [] as typeof artistsWithDetails);

      setArtistResults(uniqueArtists as any);

      // Search lists in database
      const { data: listsData } = await supabase
        .from("lists")
        .select("id, title, profiles(username)")
        .ilike("title", `%${term}%`)
        .order("created_at", { ascending: false })
        .limit(20);

      if (listsData) {
        const listsWithDetails = await Promise.all(
          listsData.map(async (list: any) => {
            const { data: firstItem } = await supabase
              .from("list_items")
              .select("albums(artwork_url)")
              .eq("list_id", list.id)
              .limit(1)
              .maybeSingle();

            const { count } = await supabase
              .from("list_items")
              .select("*", { count: "exact", head: true })
              .eq("list_id", list.id);

            return {
              ...list,
              artwork_url: firstItem?.albums?.artwork_url || null,
              album_count: count || 0,
            };
          })
        );
        setListResults(listsWithDetails);
      }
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
        <div className="flex justify-center">
          <TabsList>
            <TabsTrigger value="albums">Albums</TabsTrigger>
            <TabsTrigger value="artists">Artists</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
          </TabsList>
        </div>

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

        <TabsContent value="lists" className="mt-6">
          {loading ? (
            <div className="text-center text-muted-foreground py-8">
              Searching...
            </div>
          ) : listResults.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No lists found
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4">
              {listResults.map((list) => (
                <div
                  key={list.id}
                  onClick={() => navigate(`/list/${list.id}`)}
                  className="border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-muted/50 py-16 px-10"
                >
                  <div className="w-40 h-40 bg-muted mx-auto mb-4">
                    {list.artwork_url ? (
                      <img
                        src={list.artwork_url}
                        alt={list.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Music size={48} />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="font-medium truncate">{list.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {list.album_count || 0} {list.album_count === 1 ? 'album' : 'albums'}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      by {list.profiles.username}
                    </p>
                  </div>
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
