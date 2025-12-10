import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import AlbumGrid from "@/components/AlbumGrid";
import ArtistGrid from "@/components/ArtistGrid";
import ListGrid from "@/components/ListGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";


interface ListResult {
  id: string;
  title: string;
  profiles: {
    username: string;
  };
  artwork_url?: string | null;
  album_count?: number;
}

interface PersonResult {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentTab = searchParams.get("tab") || "albums";
  const { toast } = useToast();
  const [albumResults, setAlbumResults] = useState<AlbumSearchResult[]>([]);
  const [artistResults, setArtistResults] = useState<ArtistSearchResult[]>([]);
  const [listResults, setListResults] = useState<ListResult[]>([]);
  const [peopleResults, setPeopleResults] = useState<PersonResult[]>([]);
  const [loading, setLoading] = useState(false);
  const query = searchParams.get("q") || "";

  useEffect(() => {
    if (query.trim()) {
      performSearch(query);
    } else {
      setAlbumResults([]);
      setArtistResults([]);
      setListResults([]);
      setPeopleResults([]);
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
      
      // Fetch album counts for each artist
      const { getArtistAlbums } = await import("@/lib/apple-music");
      const artistsWithAlbums = await Promise.all(
        artists.map(async (artist) => {
          const artistAlbums = await getArtistAlbums(artist.artistId);
          return {
            ...artist,
            albumCount: artistAlbums.length,
            artworkUrl: artistAlbums[0]?.artworkUrl,
          };
        })
      );
      
      // Deduplicate artists by name (case-insensitive), keeping first occurrence
      const uniqueArtists = artistsWithAlbums.reduce((acc, artist) => {
        const existingIndex = acc.findIndex(
          a => a.name.toLowerCase() === artist.name.toLowerCase()
        );
        if (existingIndex === -1) {
          acc.push(artist);
        }
        return acc;
      }, [] as typeof artistsWithAlbums);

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

      // Search people in database
      const { data: peopleData } = await supabase
        .from("profiles")
        .select("id, username, first_name, last_name, avatar_url")
        .or(`username.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`)
        .order("username", { ascending: true })
        .limit(20);

      if (peopleData) {
        setPeopleResults(peopleData);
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

    await createOrNavigateToAlbum(album, navigate, (error) => {
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    });
  };

  const handleArtistClick = async (artistId: string) => {
    const artist = artistResults.find(a => a.artistId === artistId);
    if (!artist) return;

    try {
      // Check if artist already exists
      const { data: existing } = await supabase
        .from("artists")
        .select("slug")
        .eq("apple_music_id", artistId)
        .maybeSingle();

      if (existing) {
        navigate(`/artist/${existing.slug}`);
        return;
      }

      // Generate slug
      const { data: slug } = await supabase.rpc('generate_artist_slug', {
        artist_name: artist.name
      });

      // Insert new artist
      const { data, error } = await supabase
        .from("artists")
        .insert({
          apple_music_id: artistId,
          name: artist.name,
          slug: slug || '',
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        navigate(`/artist/${data.slug}`);
      }
    } catch (error) {
      console.error("Error saving artist:", error);
      toast({
        title: "Error",
        description: "Could not save artist. Please try again.",
        variant: "destructive",
      });
    }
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
      <h1 className="text-2xl font-bold mb-6 text-center md:text-left">Results for "{query}"</h1>

      <Tabs value={currentTab} onValueChange={(value) => setSearchParams({ q: query, tab: value })}>
        <div className="flex justify-center">
          <TabsList>
            <TabsTrigger value="albums">Albums</TabsTrigger>
            <TabsTrigger value="artists">Artists</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
            <TabsTrigger value="people">People</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="albums" className="mt-6">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Searching...</div>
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
            <div className="py-8 text-center text-muted-foreground">Searching...</div>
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
            <div className="py-8 text-center text-muted-foreground">Searching...</div>
          ) : (
            <ListGrid
              lists={listResults}
              showOwner
              onListClick={(listId) => navigate(`/list/${listId}`)}
              emptyMessage="No lists found"
            />
          )}
        </TabsContent>

        <TabsContent value="people" className="mt-6">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Searching...</div>
          ) : peopleResults.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No people found</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {peopleResults.map((person) => {
                const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
                return (
                  <div
                    key={person.id}
                    className="py-4 px-3 md:py-16 md:px-10 border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => navigate(`/u/${person.username}`)}
                  >
                    <div className="flex flex-col items-center">
                      <div className="w-full aspect-square md:max-w-40 flex items-center justify-center mb-2">
                        <div className="w-8 h-8 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                          {person.avatar_url ? (
                            <img src={person.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {person.username[0]?.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-sm font-medium truncate w-full text-center">{person.username}</p>
                      {realName && (
                        <p className="text-xs text-muted-foreground truncate w-full text-center">{realName}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Search;
