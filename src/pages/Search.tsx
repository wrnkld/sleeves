import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum, generateClientAlbumSlug, generateClientArtistSlug } from "@/lib/album-utils";
import { fetchListDetails } from "@/lib/list-utils";
import AlbumGrid from "@/components/AlbumGrid";
import ArtistGrid from "@/components/ArtistGrid";
import ListGrid from "@/components/ListGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useQuickAlbumActions } from "@/hooks/useQuickAlbumActions";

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
 * SearchAlbumsTab component with quick actions
 */
const SearchAlbumsTab = ({
  loading,
  showSearchLoader,
  albumResults,
  onAlbumClick,
}: {
  loading: boolean;
  showSearchLoader: boolean;
  albumResults: AlbumSearchResult[];
  onAlbumClick: (albumId: string, e: React.MouseEvent) => void;
}) => {
  const { statuses, toggleFavorite, toggleCurrent, userId, dbAlbumMap, getDbAlbumId } = useQuickAlbumActions(albumResults);

  if (loading) {
    return showSearchLoader ? (
      <FullScreenLoader className="py-2" />
    ) : (
      <div className="py-4" aria-busy="true" />
    );
  }

  return (
    <AlbumGrid
      albums={albumResults.map((album) => ({
        id: album.appleId,
        album_title: album.albumTitle,
        artist_name: album.artistName,
        year: album.year,
        artwork_url: album.artworkUrl,
        apple_music_id: album.appleId,
        slug: generateClientAlbumSlug(album.artistName, album.albumTitle),
      }))}
      onAlbumClick={onAlbumClick}
      showQuickActions={!!userId}
      albumStatuses={statuses}
      onToggleFavorite={toggleFavorite}
      onToggleCurrent={toggleCurrent}
      userId={userId || undefined}
      dbAlbumIdMap={dbAlbumMap}
      getDbAlbumId={getDbAlbumId}
    />
  );
};

/**
 * Search page component for finding albums, artists, lists, and people.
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
  const showSearchLoader = useStableLoading(loading);
  const query = searchParams.get("q") || "";
  const requestIdRef = useRef(0);

  // Set document title
  useDocumentTitle(query ? `Search: ${query}` : "Search");

  const performSearch = useCallback(async (term: string) => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const escapeLikePattern = (str: string): string => {
        return str
          .replace(/\\/g, '\\\\')
          .replace(/%/g, '\\%')
          .replace(/_/g, '\\_');
      };

      const escapedTerm = escapeLikePattern(term);
      
      const [albums, artists] = await Promise.all([
        searchAlbums(term),
        searchArtists(term),
      ]);
      
      // Guard against stale responses
      if (currentRequestId !== requestIdRef.current) return;
      
      setAlbumResults(albums);
      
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
      
      // Guard against stale responses
      if (currentRequestId !== requestIdRef.current) return;
      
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

      const { data: listsData } = await supabase
        .from("lists")
        .select("id, title, profiles(username)")
        .ilike("title", `%${escapedTerm}%`)
        .order("created_at", { ascending: false })
        .limit(20);

      // Guard against stale responses
      if (currentRequestId !== requestIdRef.current) return;

      if (listsData) {
        // Batch fetch artwork and counts for all lists
        const listIds = listsData.map((list: any) => list.id);
        const detailsMap = await fetchListDetails(listIds);
        
        // Guard against stale responses
        if (currentRequestId !== requestIdRef.current) return;
        
        const listsWithDetails = listsData.map((list: any) => {
          const details = detailsMap.get(list.id);
          return {
            ...list,
            artwork_url: details?.artwork_url || null,
            album_count: details?.album_count || 0,
          };
        });
        
        setListResults(listsWithDetails);
      }

      const searchTerms = term.trim().split(/\s+/).filter(Boolean);
      
      // Only search people if there are valid search terms
      if (searchTerms.length > 0) {
        const escapedTerms = searchTerms.map(t => escapeLikePattern(t));
        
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

        // Guard against stale responses
        if (currentRequestId !== requestIdRef.current) return;

        if (peopleData) {
          setPeopleResults(peopleData);
        }
      } else {
        setPeopleResults([]);
      }
    } catch (error) {
      // Only show error for latest request
      if (currentRequestId !== requestIdRef.current) return;
      
      console.error("Search error:", error);
      toast({
        title: "Search failed",
        description: "Could not perform search. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Only update loading state for latest request
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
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

  const handleAlbumClick = (albumId: string, e: React.MouseEvent) => {
    const album = albumResults.find(a => a.appleId === albumId);
    if (!album) return;

    // Fire and forget - navigation happens inside createOrNavigateToAlbum
    createOrNavigateToAlbum(album, navigate, (error) => {
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    });
  };

  const handleArtistClick = async (artistId: string, e: React.MouseEvent) => {
    const artist = artistResults.find(a => a.artistId === artistId);
    if (!artist) return;

    try {
      const { data: existing } = await supabase
        .from("artists")
        .select("slug")
        .eq("apple_music_id", artistId)
        .maybeSingle();

      if (existing) {
        navigate(`/artist/${existing.slug}`);
        return;
      }

      const { data: slug } = await supabase.rpc('generate_artist_slug', {
        artist_name: artist.name
      });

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
          <SearchAlbumsTab
            loading={loading}
            showSearchLoader={showSearchLoader}
            albumResults={albumResults}
            onAlbumClick={handleAlbumClick}
          />
        </TabsContent>

        <TabsContent value="artists" className="mt-6">
          {loading ? (
            showSearchLoader ? (
              <FullScreenLoader className="py-2" />
            ) : (
              <div className="py-4" aria-busy="true" />
            )
          ) : (
            <ArtistGrid
              artists={artistResults.map(artist => ({
                id: artist.artistId,
                name: artist.name,
                genre: artist.genre,
                albumCount: (artist as any).albumCount || 0,
                artworkUrl: (artist as any).artworkUrl,
                slug: generateClientArtistSlug(artist.name),
              }))}
              onArtistClick={handleArtistClick}
            />
          )}
        </TabsContent>

        <TabsContent value="lists" className="mt-6">
          {loading ? (
            showSearchLoader ? (
              <FullScreenLoader className="py-2" />
            ) : (
              <div className="py-4" aria-busy="true" />
            )
          ) : (
            <ListGrid
              lists={listResults}
              showOwner
              onListClick={(listId, e) => navigate(`/list/${listId}`)}
              emptyMessage="No lists found"
            />
          )}
        </TabsContent>

        <TabsContent value="people" className="mt-6">
          {loading ? (
            showSearchLoader ? (
              <FullScreenLoader className="py-2" />
            ) : (
              <div className="py-4" aria-busy="true" />
            )
          ) : peopleResults.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No people found</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {peopleResults.map((person) => {
                const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
                const handlePersonClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  navigate(`/u/${person.username}`);
                };
                return (
                  <a
                    key={person.id}
                    href={`/u/${person.username}`}
                    onClick={handlePersonClick}
                    className="block py-4 px-3 md:py-16 md:px-10 border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-hover-overlay transition-colors"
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
                  </a>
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