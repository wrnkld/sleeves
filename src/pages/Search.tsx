import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import AlbumGrid from "@/components/AlbumGrid";
import ArtistGrid from "@/components/ArtistGrid";
import ListGrid from "@/components/ListGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { User } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";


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

/**
 * Search page component for finding albums, artists, lists, and people.
 * 
 * Features:
 * - Multi-source search (Apple Music API + database)
 * - Tabbed results (Albums, Artists, Lists, People)
 * - Real-time search as user types (via URL query params)
 * - Secure search with SQL injection prevention
 * 
 * Search behavior:
 * - Albums & Artists: Searched via Apple Music API
 * - Lists: Searched in database by title
 * - People: Searched in database by username, first name, or last name
 * 
 * @returns Search page component
 */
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

  /**
   * Performs a multi-source search across albums, artists, lists, and people.
   * 
   * Security: Escapes special SQL LIKE characters to prevent injection attacks.
   * 
   * Search sources:
   * 1. Albums & Artists: Apple Music API (external)
   * 2. Lists: Database search by title
   * 3. People: Database search by username, first name, or last name
   * 
   * @param term - Search query string (will be escaped for database queries)
   */
  const performSearch = useCallback(async (term: string) => {
    setLoading(true);
    try {
      /**
       * Escapes special characters for SQL LIKE patterns to prevent SQL injection.
       * In SQL LIKE, % and _ are wildcards, and \ is the escape character.
       * We escape these so they're treated as literal characters in the search.
       */
      const escapeLikePattern = (str: string): string => {
        return str
          .replace(/\\/g, '\\\\')  // Escape backslashes first (must be first)
          .replace(/%/g, '\\%')     // Escape percent signs (wildcard)
          .replace(/_/g, '\\_');    // Escape underscores (single char wildcard)
      };

      const escapedTerm = escapeLikePattern(term);
      
      const [albums, artists] = await Promise.all([
        searchAlbums(term),
        searchArtists(term),
      ]);
      setAlbumResults(albums);
      
      // Fetch album counts/artwork for a small subset of artists to avoid rate-limits.
      const { getArtistAlbums } = await import("@/lib/apple-music");
      const ARTIST_ENRICH_LIMIT = 10;
      const artistsWithAlbums = await Promise.all(
        artists.map(async (artist, index) => {
          if (index >= ARTIST_ENRICH_LIMIT) {
            return {
              ...artist,
              albumCount: 0,
              artworkUrl: undefined,
            };
          }

          const artistAlbums = await getArtistAlbums(artist.artistId);
          return {
            ...artist,
            albumCount: artistAlbums.length,
            artworkUrl: artistAlbums[0]?.artworkUrl,
          };
        })
      );

      // Note: don't dedupe artists by name; many different artists share the same name.
      // If Apple Music returns duplicates, dedupe by ID at the API layer instead.
      setArtistResults(artistsWithAlbums as any);

      // Search lists in database
      const { data: listsData } = await supabase
        .from("lists")
        .select("id, title, profiles(username)")
        .ilike("title", `%${escapedTerm}%`)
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

      // Search people in database - split search terms to match first + last name combinations
      const searchTerms = term.trim().split(/\s+/).filter(Boolean);
      const escapedTerms = searchTerms.map(t => escapeLikePattern(t));
      
      // Build OR conditions for each word matching any name field
      const orConditions = escapedTerms.flatMap(t => [
        `username.ilike.%${t}%`,
        `first_name.ilike.%${t}%`,
        `last_name.ilike.%${t}%`
      ]).join(',');

      const { data: peopleData } = await supabase
        .from("profiles")
        .select("id, username, first_name, last_name, avatar_url")
        .or(orConditions)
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
  }, [toast]);

  useEffect(() => {
    if (query.trim()) {
      performSearch(query);
    } else {
      setAlbumResults([]);
      setArtistResults([]);
      setListResults([]);
      setPeopleResults([]);
    }
  }, [query, performSearch]);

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
              emptyMessage="No lists found."
            />
          )}
        </TabsContent>

        <TabsContent value="people" className="mt-6">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Searching...</div>
          ) : peopleResults.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No people found.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {peopleResults.map((person) => {
                const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
                return (
                  <ContextMenu key={person.id}>
                    <ContextMenuTrigger>
                      <div
                        className="py-4 px-3 md:py-16 md:px-10 border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent transition-colors"
                        onClick={() => navigate(`/u/${person.username}`)}
                      >
                        <div className="flex items-center justify-center mb-3">
                          <div className="w-8 h-8 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                            {person.avatar_url ? (
                              <img src={person.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-sm text-muted-foreground">
                                {person.username[0]?.toUpperCase()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1 text-center">
                          <p className="text-xs md:text-sm text-muted-foreground truncate">{person.username}</p>
                          {realName && (
                            <p className="text-sm md:text-base font-medium truncate">{realName}</p>
                          )}
                        </div>
                      </div>
                    </ContextMenuTrigger>
                    <ContextMenuContent className="w-48">
                      <ContextMenuItem
                        onClick={() => navigate(`/u/${person.username}`)}
                        className="cursor-pointer flex items-center"
                      >
                        <User className="h-4 w-4 mr-2" />
                        View profile
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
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
