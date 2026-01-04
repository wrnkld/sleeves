import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { getArtistInfo, getArtistAlbums, AlbumSearchResult, ArtistInfo } from "@/lib/apple-music";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import AlbumGrid from "@/components/AlbumGrid";
import AddToListDialog from "@/components/AddToListDialog";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ArrowUpDown } from "lucide-react";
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
  
  // Add to list dialog state
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [selectedAlbumDbId, setSelectedAlbumDbId] = useState<string | null>(null);

  const sortedAlbums = useMemo(() => {
    return [...albums].sort((a, b) => {
      const yearA = a.year || 0;
      const yearB = b.year || 0;
      return sortNewestFirst ? yearB - yearA : yearA - yearB;
    });
  }, [albums, sortNewestFirst]);

  // Quick actions hook for favorite/current buttons
  const { userId, statuses, toggleFavorite, toggleCurrent, getDbAlbumId } = useQuickAlbumActions(albums);
  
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

  const handleAlbumClick = async (albumId: string, e: React.MouseEvent) => {
    const album = albums.find(a => a.appleId === albumId);
    if (!album) return;

    await createOrNavigateToAlbum(album, navigate, (error) => {
      toast({
        title: "Error",
        description: "Could not save album. Please try again.",
        variant: "destructive",
      });
    });
  };

  const handleAddToList = async (appleId: string) => {
    const dbId = await getDbAlbumId(appleId);
    if (dbId) {
      setSelectedAlbumDbId(dbId);
      setListDialogOpen(true);
    }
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
                <ArrowUpDown className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{sortNewestFirst ? "Newest first" : "Oldest first"}</p>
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
        }))}
        onAlbumClick={handleAlbumClick}
        showQuickActions={!!userId}
        albumStatuses={statuses}
        onToggleFavorite={toggleFavorite}
        onToggleCurrent={toggleCurrent}
        onAddToList={userId ? handleAddToList : undefined}
      />

      {userId && selectedAlbumDbId && (
        <AddToListDialog
          albumId={selectedAlbumDbId}
          userId={userId}
          open={listDialogOpen}
          onOpenChange={setListDialogOpen}
        />
      )}
    </div>
  );
};

export default Artist;
