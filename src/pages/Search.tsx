import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import type { AlbumSearchResult, ArtistSearchResult } from "@/lib/apple-music";
import { searchAppleCatalog } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import { fetchListDetails } from "@/lib/list-utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useAuth } from "@/contexts/AuthContext";
import SearchAlbumsTab from "@/components/search/SearchAlbumsTab";
import SearchArtistsTab from "@/components/search/SearchArtistsTab";
import SearchListsTab from "@/components/search/SearchListsTab";
import SearchPeopleTab from "@/components/search/SearchPeopleTab";

interface ListResult {
  id: string;
  slug?: string;
  title: string;
  profiles: { username: string };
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

const escapeLikePattern = (str: string): string =>
  str.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentTab = searchParams.get("tab") || "albums";

  const [albumResults, setAlbumResults] = useState<AlbumSearchResult[]>([]);
  const [artistResults, setArtistResults] = useState<ArtistSearchResult[]>([]);
  const [listResults, setListResults] = useState<ListResult[]>([]);
  const [peopleResults, setPeopleResults] = useState<PersonResult[]>([]);
  const [loading, setLoading] = useState(false);
  const { userId: currentUserId } = useAuth();
  const showSearchLoader = useStableLoading(loading);
  const query = searchParams.get("q") || "";
  const requestIdRef = useRef(0);

  useDocumentTitle(query ? `Search: ${query}` : "Search");

  const performSearch = useCallback(async (term: string) => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const escapedTerm = escapeLikePattern(term);

      const { albums, artists } = await searchAppleCatalog(term);
      if (currentRequestId !== requestIdRef.current) return;

      setAlbumResults(albums);

      // Dedupe artists by name (case-insensitive)
      const uniqueArtists = artists.reduce((acc, artist) => {
        if (!acc.some(a => a.name.toLowerCase() === artist.name.toLowerCase())) {
          acc.push(artist);
        }
        return acc;
      }, [] as typeof artists);
      setArtistResults(uniqueArtists);

      const { data: listsData } = await supabase
        .from("lists")
        .select("id, title, slug, profiles(username)")
        .ilike("title", `%${escapedTerm}%`)
        .order("created_at", { ascending: false })
        .limit(20);

      if (currentRequestId !== requestIdRef.current) return;

      if (listsData) {
        const detailsMap = await fetchListDetails(listsData.map((l) => l.id));
        if (currentRequestId !== requestIdRef.current) return;
        setListResults(
          listsData.map((list) => {
            const details = detailsMap.get(list.id);
            return { ...list, artwork_url: details?.artwork_url || null, album_count: details?.album_count || 0 };
          })
        );
      }

      const searchTerms = term.trim().split(/\s+/).filter(Boolean);
      if (searchTerms.length > 0) {
        const orConditions = searchTerms
          .map(escapeLikePattern)
          .flatMap(t => [`username.ilike.%${t}%`, `first_name.ilike.%${t}%`, `last_name.ilike.%${t}%`])
          .join(',');

        const { data: peopleData } = await supabase
          .from("profiles")
          .select("id, username, first_name, last_name, avatar_url")
          .or(orConditions)
          .order("username", { ascending: true })
          .limit(20);

        if (currentRequestId !== requestIdRef.current) return;
        if (peopleData) setPeopleResults(peopleData);
      } else {
        setPeopleResults([]);
      }
    } catch (error) {
      if (currentRequestId !== requestIdRef.current) return;
      console.error("Search error:", error);
      toast.error("Could not perform search. Please try again.");
    } finally {
      if (currentRequestId === requestIdRef.current) setLoading(false);
    }
  }, []);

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

  const handleAlbumClick = (albumIdOrSlug: string) => {
    const album = albumResults.find((a) => a.appleId === albumIdOrSlug);
    if (!album) return;
    createOrNavigateToAlbum(album, navigate, () => {
      toast.error("Could not save album. Please try again.");
    });
  };

  const handleArtistClick = async (artistId: string) => {
    const artist = artistResults.find(a => a.artistId === artistId);
    if (!artist) return;
    try {
      const { data: existing } = await supabase
        .from("artists").select("slug").eq("apple_music_id", artistId).maybeSingle();
      if (existing) { navigate(`/artist/${existing.slug}`); return; }

      const { data: slug } = await supabase.rpc('generate_artist_slug', { artist_name: artist.name });
      const { data, error } = await supabase
        .from("artists").insert({ apple_music_id: artistId, name: artist.name, slug: slug || '' }).select().single();
      if (error) throw error;
      if (data) navigate(`/artist/${data.slug}`);
    } catch (error) {
      console.error("Error saving artist:", error);
      toast.error("Could not save artist. Please try again.");
    }
  };

  if (!query.trim()) {
    return (
      <div className="py-6">
        <h1 className="text-2xl font-bold mb-6">Search</h1>
        <div className="text-center text-muted-foreground py-8">Search for albums you love</div>
      </div>
    );
  }

  return (
    <div className="py-6">
      <Tabs value={currentTab} onValueChange={(value) => {
        setSearchParams(prev => { const next = new URLSearchParams(prev); next.set("tab", value); return next; });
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
          <SearchAlbumsTab loading={loading} showSearchLoader={showSearchLoader} albumResults={albumResults} />
        </TabsContent>
        <TabsContent value="artists" className="mt-6">
          <SearchArtistsTab loading={loading} showSearchLoader={showSearchLoader} artistResults={artistResults} onArtistClick={handleArtistClick} />
        </TabsContent>
        <TabsContent value="lists" className="mt-6">
          <SearchListsTab loading={loading} showSearchLoader={showSearchLoader} listResults={listResults} onListClick={(listId, e) => {
            const list = listResults.find(l => l.id === listId);
            navigate(`/list/${list?.slug || listId}`);
          }} />
        </TabsContent>
        <TabsContent value="people" className="mt-6">
          <SearchPeopleTab loading={loading} showSearchLoader={showSearchLoader} peopleResults={peopleResults} currentUserId={currentUserId} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Search;
