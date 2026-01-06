import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { getArtistInfo, getArtistAlbums, AlbumSearchResult, ArtistInfo } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum, generateClientAlbumSlug } from "@/lib/album-utils";
import AlbumGrid from "@/components/AlbumGrid";
import { useToast } from "@/hooks/use-toast";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import { CalendarArrowDown, CalendarArrowUp } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useQuickAlbumActions } from "@/hooks/useQuickAlbumActions";
import TourDates, { BandsintownEvent } from "@/components/TourDates";

const Artist = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [albums, setAlbums] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("albums");
  const [tourDates, setTourDates] = useState<BandsintownEvent[]>([]);
  const [tourDatesLoading, setTourDatesLoading] = useState(true);
  
  // Read sort order from URL, default to newest first
  const sortNewestFirst = searchParams.get("sort") !== "oldest";
  const showLoader = useStableLoading(loading);

  // Set document title
  useDocumentTitle(artist?.name || null);

  const sortedAlbums = useMemo(() => {
    return [...albums].sort((a, b) => {
      const yearA = a.year || 0;
      const yearB = b.year || 0;
      return sortNewestFirst ? yearB - yearA : yearA - yearB;
    });
  }, [albums, sortNewestFirst]);

  // Quick actions hook for favorite/current buttons — single source of truth
  const { userId, statuses, toggleFavorite, toggleCurrent, getDbAlbumId, dbAlbumMap } = useQuickAlbumActions(albums);
  
  useEffect(() => {
    if (slug) {
      loadArtist();
    }
  }, [slug]);

  // Fetch tour dates when artist is loaded
  useEffect(() => {
    if (!artist?.name) return;

    const fetchTourDates = async () => {
      setTourDatesLoading(true);
      try {
        const encodedArtist = encodeURIComponent(artist.name);
        const response = await fetch(
          `https://rest.bandsintown.com/artists/${encodedArtist}/events?app_id=lovable_music_app&date=upcoming`
        );
        
        if (response.ok) {
          const data = await response.json();
          setTourDates(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Error fetching tour dates:", err);
      } finally {
        setTourDatesLoading(false);
      }
    };

    fetchTourDates();
  }, [artist?.name]);

  const loadArtist = async () => {
    if (!slug) return;

    setLoading(true);
    try {
      // Look up artist by slug to get apple_music_id
      const { data: artistRecord } = await supabase
        .from("artists")
        .select("apple_music_id, name")
        .eq("slug", slug)
        .maybeSingle();

      if (!artistRecord) {
        setArtist(null);
        setAlbums([]);
        setLoading(false);
        return;
      }

      const [artistInfo, artistAlbums] = await Promise.all([
        getArtistInfo(artistRecord.apple_music_id),
        getArtistAlbums(artistRecord.apple_music_id),
      ]);

      if (!artistInfo && artistAlbums.length === 0) {
        setArtist(null);
        setAlbums([]);
        toast({
          title: "Error",
          description: "Could not load artist. Please try again.",
          variant: "destructive",
        });
      } else {
        setArtist(artistInfo);
        setAlbums(artistAlbums);
      }
    } catch (error) {
      console.error("Error loading artist:", error);
      toast({
        title: "Error",
        description: "Could not load artist. The service may be temporarily unavailable.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAlbumClick = async (albumIdOrSlug: string, e: React.MouseEvent) => {
    // albumIdOrSlug could be the slug (from AlbumGrid) or the appleId
    // We need to find by appleId since that's what albums array uses
    const album = albums.find(a => a.appleId === albumIdOrSlug) || 
                  albums.find(a => generateClientAlbumSlug(a.artistName, a.albumTitle) === albumIdOrSlug);
    if (!album) return;

    await createOrNavigateToAlbum(album, navigate, (error) => {
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    });
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!artist) {
    return (
      <div className="py-8 text-center text-muted-foreground">Artist not found</div>
    );
  }

  const hasTourDates = !tourDatesLoading && tourDates.length > 0;

  const albumGrid = (
    <AlbumGrid
      albums={sortedAlbums.map(album => ({
        id: album.appleId,
        album_title: album.albumTitle,
        artist_name: album.artistName,
        year: album.year,
        artwork_url: album.artworkUrl,
        apple_music_id: album.appleId,
        slug: generateClientAlbumSlug(album.artistName, album.albumTitle),
      }))}
      onAlbumClick={handleAlbumClick}
      showQuickActions={!!userId}
      albumStatuses={statuses}
      onToggleFavorite={toggleFavorite}
      onToggleCurrent={toggleCurrent}
      userId={userId || undefined}
      dbAlbumIdMap={dbAlbumMap}
      getDbAlbumId={getDbAlbumId}
    />
  );

  const sortButton = (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSearchParams(sortNewestFirst ? { sort: "oldest" } : {})}
            className="h-8 w-8 rounded-lg"
          >
            {sortNewestFirst ? (
              <CalendarArrowDown className="w-4 h-4" />
            ) : (
              <CalendarArrowUp className="w-4 h-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{sortNewestFirst ? "Oldest first" : "Newest first"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  // No tour dates — simple layout without tabs
  if (!hasTourDates) {
    return (
      <div className="p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="w-8" />
          <h1 className="text-3xl font-bold">{artist.name}</h1>
          <div className="w-8">{sortButton}</div>
        </div>
        {albumGrid}
      </div>
    );
  }

  // Has tour dates — show tabs
  return (
    <div className="p-8">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="mb-6 flex items-center justify-between">
          <div className="w-8" />
          
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold">{artist.name}</h1>
            <TabsList className="bg-muted/50">
              <TabsTrigger value="albums">Albums</TabsTrigger>
              <TabsTrigger value="tour">Tour Dates</TabsTrigger>
            </TabsList>
          </div>

          <div className="w-8">
            {activeTab === "albums" && sortButton}
          </div>
        </div>

        <TabsContent value="albums" className="mt-0">
          {albumGrid}
        </TabsContent>

        <TabsContent value="tour" className="mt-0">
          <TourDates artistName={artist.name} events={tourDates} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Artist;
