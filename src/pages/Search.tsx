import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { searchAlbums, searchArtists, AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { ensureAlbumExists, generateClientAlbumSlug, generateClientArtistSlug } from "@/lib/album-utils";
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
import { useAlbumModal } from "@/contexts/AlbumModalContext";

interface ListResult {
  id: string;
  title: string;
  profiles: {
    username: string;
  };
  artwork_url?: string | null;
  album_count?: number;
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id?: string;
  slug?: string;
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
  onAlbumClick: (album: Album, e: React.MouseEvent) => void;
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
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const showSearchLoader = useStableLoading(loading);
  const query = searchParams.get("q") || "";
  const requestIdRef = useRef(0);

  // Get current user
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);
    };
    getUser();
  }, []);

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
            artwork_stack: details?.artwork_stack || [],
            album_count: details?.album_count || 0,
          };
        });
        
        setListResults(listsWithDetails);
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
    }
  }, [query, performSearch]);

  const { openAlbum } = useAlbumModal();

  const handleAlbumClick = async (album: { id: string; album_title: string; artist_name: string; year?: number; artwork_url?: string; apple_music_id?: string; slug?: string }, e: React.MouseEvent) => {
    const appleAlbum = albumResults.find((a) => a.appleId === album.id);
    if (!appleAlbum) return;

    try {
      const dbAlbum = await ensureAlbumExists(appleAlbum);
      openAlbum(dbAlbum);
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    }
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
      <div className="relative">
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10">
          <h1 className="text-4xl md:text-6xl font-bold text-foreground/80 drop-shadow-lg">
            Search
          </h1>
        </div>
        <div className="text-center text-muted-foreground py-8">
          Search for albums you love
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Search query - fixed center of viewport */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10">
        <h1 className="text-4xl md:text-6xl font-bold text-foreground/80 drop-shadow-lg text-center px-4">
          "{query}"
        </h1>
      </div>

      <Tabs value={currentTab} onValueChange={(value) => {
        setSearchParams(prev => {
          const next = new URLSearchParams(prev);
          next.set("tab", value);
          return next;
        });
      }}>
        {/* Tabs fixed at top */}
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20">
          <TabsList>
            <TabsTrigger value="albums">Albums</TabsTrigger>
            <TabsTrigger value="artists">Artists</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="albums" className="mt-0">
          <SearchAlbumsTab
            loading={loading}
            showSearchLoader={showSearchLoader}
            albumResults={albumResults}
            onAlbumClick={handleAlbumClick}
          />
        </TabsContent>

        <TabsContent value="artists" className="mt-0">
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

        <TabsContent value="lists" className="mt-0">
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
      </Tabs>
    </div>
  );
};

export default Search;