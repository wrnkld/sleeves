import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import ListGrid from "@/components/ListGrid";
import PeopleGrid from "@/components/PeopleGrid";
import CreateListDialog from "@/components/CreateListDialog";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId } from "@/lib/album-utils";
import { Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FullScreenLoader from "@/components/FullScreenLoader";
import EditorialNotes from "@/components/EditorialNotes";
import AlbumHero from "@/components/AlbumHero";

interface AlbumDetails {
  editorialNotes?: string;
  tracks: {
    id: string;
    name: string;
    durationMs: number;
    trackNumber: number;
    previewUrl: string | null;
  }[];
}

const formatDuration = (ms: number): string => {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

const TrackList = ({
  tracks,
  loading,
}: {
  tracks?: AlbumDetails["tracks"];
  loading?: boolean;
}) => {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!tracks || tracks.length === 0) {
    return (
      <p className="text-muted-foreground py-4 text-center">
        No tracks available
      </p>
    );
  }

  return (
    <div className="space-y-0">
      {tracks.map((track) => (
        <div
          key={track.id}
          className="relative flex items-center gap-3 py-2 px-3"
        >
          <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />
          <span className="text-muted-foreground text-sm w-5 shrink-0 flex items-center justify-center">
            {track.trackNumber}
          </span>
          <span className="text-sm flex-1 min-w-0">{track.name}</span>
          <span className="text-muted-foreground text-sm shrink-0">
            {formatDuration(track.durationMs)}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * Album detail page component.
 *
 * Layout:
 * - Full-bleed 50/50 hero (art left, metadata right)
 * - Narrow content below (same width as nav: max-w-2xl)
 */
const Album = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const appleId = searchParams.get("aid");

  const albumExistsRef = useRef(false);
  const [albumReloadToken, setAlbumReloadToken] = useState(0);
  const [isResolvingAid, setIsResolvingAid] = useState(false);

  const {
    album,
    loading,
    isNavigating,
    isFavorite,
    isCurrent,
    userId,
    lists,
    userLists,
    albumDetails,
    loadingDetails,
    currentUsers,
    favoriteUsers,
    setIsFavorite,
    setIsCurrent,
    setUserLists,
    reloadLists,
    reloadUserLists,
    reloadStatusUsers,
  } = useAlbum(id, albumReloadToken);

  useEffect(() => {
    albumExistsRef.current = !!album;
  }, [album]);

  useEffect(() => {
    if (!id || !appleId) return;

    let cancelled = false;
    setIsResolvingAid(true);

    (async () => {
      try {
        const slug = await ensureAlbumExistsByAppleId(appleId);

        if (cancelled) return;

        if (slug && slug !== id) {
          navigate(`/album/${slug}`, { replace: true });
          return;
        }

        if (!albumExistsRef.current) {
          setAlbumReloadToken((t) => t + 1);
        }
      } catch {
        // Fall back to "Album not found" state
      } finally {
        if (!cancelled) setIsResolvingAid(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, appleId, navigate]);

  const {
    toggleFavorite: baseToggleFavorite,
    toggleCurrent: baseToggleCurrent,
    handleAddToList,
    handleCreateList: createList,
    handleArtistClick,
    isFavoritePending,
    isCurrentPending,
  } = useAlbumActions(
    album,
    userId,
    isFavorite,
    isCurrent,
    setIsFavorite,
    setIsCurrent,
    () => null,
    setUserLists,
    async () => {},
    reloadLists,
    reloadUserLists
  );

  const toggleFavorite = async () => {
    await baseToggleFavorite();
    await reloadStatusUsers();
  };

  const toggleCurrent = async () => {
    await baseToggleCurrent();
    await reloadStatusUsers();
  };

  const [createListDialogOpen, setCreateListDialogOpen] = useState(false);

  const activeTab = searchParams.get("tab") || "details";
  const isLoading =
    isResolvingAid ||
    isNavigating ||
    loading ||
    (activeTab === "details" && loadingDetails);
  const showLoader = useStableLoading(isLoading);

  useDocumentTitle(
    album ? `${album.album_title} by ${album.artist_name}` : null
  );

  if (isLoading && !album) {
    return showLoader ? (
      <FullScreenLoader />
    ) : (
      <div className="py-4" aria-busy="true" />
    );
  }

  if (!album) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Album not found
      </div>
    );
  }

  return (
    <div
      className={`transition-opacity duration-150 ${
        isNavigating ? "opacity-60 pointer-events-none" : ""
      }`}
    >
      {/* Full-bleed hero - no max-width constraint */}
      <AlbumHero
        artworkUrl={album.artwork_url}
        albumTitle={album.album_title}
        artistName={album.artist_name}
        year={album.year}
        onArtistClick={handleArtistClick}
        userId={userId}
        isFavorite={isFavorite}
        isCurrent={isCurrent}
        isFavoritePending={isFavoritePending}
        isCurrentPending={isCurrentPending}
        isNavigating={isNavigating}
        userLists={userLists}
        onToggleFavorite={toggleFavorite}
        onToggleCurrent={toggleCurrent}
        onAddToList={handleAddToList}
        onCreateList={() => setCreateListDialogOpen(true)}
      />

      {/* Narrow content below - matches nav width (max-w-2xl) */}
      <div className="mx-auto max-w-2xl px-4">
        <Tabs
          value={activeTab}
          onValueChange={(value) =>
            setSearchParams((prev) => {
              const next = new URLSearchParams(prev);
              next.set("tab", value);
              return next;
            })
          }
          className="mt-6"
        >
          <div className="flex justify-center">
            <TabsList>
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="currents">Currents</TabsTrigger>
              <TabsTrigger value="favorites">Favorites</TabsTrigger>
              <TabsTrigger value="lists">Lists</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="details" className="mt-6">
            {loadingDetails ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : albumDetails?.editorialNotes ? (
              <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-start">
                <div>
                  <EditorialNotes content={albumDetails.editorialNotes} />
                </div>
                <TrackList tracks={albumDetails?.tracks} />
              </div>
            ) : (
              <div className="max-w-lg mx-auto">
                <TrackList tracks={albumDetails?.tracks} />
              </div>
            )}
          </TabsContent>
          <TabsContent value="favorites" className="mt-6">
            <PeopleGrid
              people={favoriteUsers}
              emptyMessage="No favorites yet"
              currentUserId={userId}
            />
          </TabsContent>
          <TabsContent value="currents" className="mt-6">
            <PeopleGrid
              people={currentUsers}
              emptyMessage="No currents yet"
              currentUserId={userId}
            />
          </TabsContent>
          <TabsContent value="lists" className="mt-6">
            <ListGrid
              lists={lists}
              showOwner
              onListClick={(listId) => navigate(`/list/${listId}`)}
              emptyMessage="No lists yet"
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Create List Dialog */}
      {userId && album && (
        <CreateListDialog
          userId={userId}
          albumId={album.id}
          open={createListDialogOpen}
          onOpenChange={setCreateListDialogOpen}
          navigateAfterCreate={false}
          onListCreated={async () => {
            await reloadUserLists();
            await reloadLists();
          }}
        />
      )}
    </div>
  );
};

export default Album;
