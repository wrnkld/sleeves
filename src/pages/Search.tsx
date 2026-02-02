import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import type { AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum, generateClientAlbumSlug, generateClientArtistSlug } from "@/lib/album-utils";
import { fetchListDetails } from "@/lib/list-utils";
import AlbumGrid from "@/components/AlbumGrid";
import ArtistGrid from "@/components/ArtistGrid";
import ListGrid from "@/components/ListGrid";
import PeopleGrid from "@/components/PeopleGrid";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";


const APPLE_MUSIC_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/apple-music`;

async function searchAppleCatalog(term: string): Promise<{
  albums: AlbumSearchResult[];
  artists: ArtistSearchResult[];
}> {
  const response = await fetch(APPLE_MUSIC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "search", searchTerm: term }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error || `Search failed: ${response.status}`);
  }

  const data = await response.json();

  // Albums (direct album matches)
  const directAlbums = data.results?.albums?.data || [];
  const albumResults: AlbumSearchResult[] = directAlbums.map((item: any) => ({
    appleId: item.id,
    artistName: item.attributes.artistName,
    albumTitle: item.attributes.name,
    year: item.attributes.releaseDate
      ? new Date(item.attributes.releaseDate).getFullYear()
      : undefined,
    artworkUrl: item.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
  }));

  // Albums (from song matches)
  const songs = data.results?.songs?.data || [];
  const seenAlbumIds = new Set(albumResults.map((a) => a.appleId));
  const songAlbums: AlbumSearchResult[] = [];
  for (const song of songs) {
    const album = song.relationships?.albums?.data?.[0];
    if (album && !seenAlbumIds.has(album.id)) {
      seenAlbumIds.add(album.id);
      songAlbums.push({
        appleId: album.id,
        artistName: album.attributes.artistName,
        albumTitle: album.attributes.name,
        year: album.attributes.releaseDate
          ? new Date(album.attributes.releaseDate).getFullYear()
          : undefined,
        artworkUrl: album.attributes.artwork?.url?.replace("{w}x{h}", "600x600"),
      });
    }
  }

  // Artists
  const artistsRaw = data.results?.artists?.data || [];
  const artists: ArtistSearchResult[] = artistsRaw.map((item: any) => ({
    artistId: item.id,
    name: item.attributes.name,
    genre: item.attributes.genreNames?.[0],
  }));

  return {
    albums: [...albumResults, ...songAlbums],
    artists,
  };
}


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
 * SearchAlbumsTab component with new tile style
 */
const SearchAlbumsTab = ({
  loading,
  showSearchLoader,
  albumResults,
}: {
  loading: boolean;
  showSearchLoader: boolean;
  albumResults: AlbumSearchResult[];
}) => {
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
        slug: generateClientAlbumSlug(album.artistName, album.albumTitle),
      }))}
      emptyMessage="No albums found"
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
      
      // IMPORTANT: one backend request per query (not 1 per result)
      const { albums, artists } = await searchAppleCatalog(term);
      
      // Guard against stale responses
      if (currentRequestId !== requestIdRef.current) return;
      
      setAlbumResults(albums);
      
      // Build a map of artist -> their albums from the album results (no extra API calls!)
      const artistAlbumsMap = new Map<string, { count: number; artworkUrl?: string }>();
      for (const album of albums) {
        const artistNameLower = album.artistName.toLowerCase();
        const existing = artistAlbumsMap.get(artistNameLower);
        if (!existing) {
          artistAlbumsMap.set(artistNameLower, { count: 1, artworkUrl: album.artworkUrl });
        } else {
          existing.count++;
        }
      }
      
      // Enrich artists with album data from the search results (no extra API calls)
      const artistsWithAlbums = artists.map((artist) => {
        const albumData = artistAlbumsMap.get(artist.name.toLowerCase());
        return {
          ...artist,
          albumCount: albumData?.count || 0,
          artworkUrl: albumData?.artworkUrl,
        };
      });
      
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

  const handleAlbumClick = (albumIdOrSlug: string, e: React.MouseEvent) => {
    // AlbumGrid may pass either the generated slug or the Apple Music ID.
    const album =
      albumResults.find((a) => a.appleId === albumIdOrSlug) ||
      albumResults.find(
        (a) =>
          generateClientAlbumSlug(a.artistName, a.albumTitle) === albumIdOrSlug,
      );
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
      <Tabs value={currentTab} onValueChange={(value) => {
        setSearchParams(prev => {
          const next = new URLSearchParams(prev);
          next.set("tab", value);
          return next;
        });
      }}>
        <div className="mb-6 flex flex-col items-center gap-4 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
          <h1 className="text-2xl font-bold text-center md:text-left">Results for "{query}"</h1>

          <div className="md:justify-self-center">
            <TabsList>
              <TabsTrigger value="albums">Albums</TabsTrigger>
              <TabsTrigger value="artists">Artists</TabsTrigger>
              <TabsTrigger value="lists">Lists</TabsTrigger>
              <TabsTrigger value="people">People</TabsTrigger>
            </TabsList>
          </div>

          <div className="hidden md:block" aria-hidden="true" />
        </div>

        <TabsContent value="albums" className="mt-6">
          <SearchAlbumsTab
            loading={loading}
            showSearchLoader={showSearchLoader}
            albumResults={albumResults}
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
          ) : (
            <PeopleGrid 
              people={peopleResults} 
              emptyMessage="No people found"
              currentUserId={currentUserId}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Search;