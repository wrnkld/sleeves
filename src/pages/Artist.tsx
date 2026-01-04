import { useParams, useNavigate } from "react-router-dom";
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
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useQuickAlbumActions } from "@/hooks/useQuickAlbumActions";

const Artist = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [artist, setArtist] = useState<ArtistInfo | null>(null);
  const [albums, setAlbums] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortNewestFirst, setSortNewestFirst] = useState(true);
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

  // Quick actions hook for favorite/current buttons
  const { userId, statuses, toggleFavorite, toggleCurrent, dbAlbumMap } = useQuickAlbumActions(albums);
  
  useEffect(() => {
    if (slug) {
      loadArtist();
    }
  }, [slug]);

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

  return (
    <div className="p-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-3xl font-bold text-center md:text-left">{artist.name}</h1>
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSortNewestFirst(!sortNewestFirst)}
                className="self-center md:self-auto h-8 w-8 rounded-lg"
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
      </div>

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
        getDbAlbumId={async (appleId) => {
          // Use the quick actions hook's ensureAlbumExists logic
          let dbId = dbAlbumMap.get(appleId);
          if (dbId) return dbId;
          
          const album = albums.find(a => a.appleId === appleId);
          if (!album) return null;
          
          const { data: slug } = await supabase.rpc("generate_album_slug", {
            artist_name: album.artistName,
            album_title: album.albumTitle,
          });
          
          const { data: newAlbum, error } = await supabase
            .from("albums")
            .insert({
              apple_music_id: appleId,
              artist_name: album.artistName,
              album_title: album.albumTitle,
              year: album.year || null,
              artwork_url: album.artworkUrl || null,
              slug: slug || "",
            })
            .select()
            .single();
          
          if (error) {
            // Might already exist (race condition), try to fetch
            const { data: existing } = await supabase
              .from("albums")
              .select("id")
              .eq("apple_music_id", appleId)
              .maybeSingle();
            
            return existing?.id || null;
          }
          
          return newAlbum?.id || null;
        }}
      />
    </div>
  );
};

export default Artist;
