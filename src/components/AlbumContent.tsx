import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import ListGrid from "@/components/ListGrid";
import PeopleGrid from "@/components/PeopleGrid";
import CreateListDialog from "@/components/CreateListDialog";
import { useAlbum } from "@/hooks/useAlbum";
import { useAlbumActions } from "@/hooks/useAlbumActions";
import { ensureAlbumExistsByAppleId } from "@/lib/album-utils";
import { Heart, ListPlus, Headphones, Check, Loader2 } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EditorialNotes from "@/components/EditorialNotes";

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
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const TrackList = ({ tracks, loading }: { tracks?: AlbumDetails["tracks"]; loading?: boolean }) => {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!tracks || tracks.length === 0) {
    return <p className="text-muted-foreground py-4 text-center">No tracks available</p>;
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

interface AlbumContentProps {
  slug: string;
  appleId?: string | null;
}

const AlbumContent = ({ slug, appleId }: AlbumContentProps) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [localTab, setLocalTab] = useState("details");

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
  } = useAlbum(slug, albumReloadToken);

  useEffect(() => {
    albumExistsRef.current = !!album;
  }, [album]);

  useEffect(() => {
    if (!slug || !appleId) return;

    let cancelled = false;
    setIsResolvingAid(true);

    (async () => {
      try {
        await ensureAlbumExistsByAppleId(appleId);
        if (cancelled) return;
        if (!albumExistsRef.current) {
          setAlbumReloadToken((t) => t + 1);
        }
      } catch {
        // Fall back to normal state
      } finally {
        if (!cancelled) setIsResolvingAid(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, appleId]);

  const {
    toggleFavorite: baseToggleFavorite,
    toggleCurrent: baseToggleCurrent,
    handleAddToList,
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

  const isLoading = isResolvingAid || isNavigating || loading || (localTab === "details" && loadingDetails);

  if (isLoading && !album) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!album) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        Album not found
      </div>
    );
  }

  // Mobile: stacked layout, both sections scroll together
  if (isMobile) {
    return (
      <div className="h-full overflow-y-auto">
        {/* Artwork - full width */}
        <div className="w-full aspect-square bg-muted">
          {album.artwork_url ? (
            <img
              src={album.artwork_url}
              alt={`${album.album_title} by ${album.artist_name}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              No cover
            </div>
          )}
        </div>

        {/* Details */}
        <div className="p-6">
          <div className="text-center mb-6">
            <p 
              className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors mb-1"
              onClick={handleArtistClick}
            >
              {album.artist_name}
            </p>
            <h1 className="text-xl font-bold mb-1">{album.album_title}</h1>
            <p className="text-sm text-muted-foreground">{album.year || "—"}</p>

            {/* Action buttons */}
            {userId && (
              <TooltipProvider>
                <div className="flex gap-2 justify-center mt-4">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        onClick={toggleCurrent}
                        disabled={isCurrentPending || isNavigating}
                        className={`h-8 rounded-md transition-colors duration-200 ${isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
                      >
                        <Headphones className="w-4 h-4 flex-shrink-0" />
                        {isCurrent && <Check className="w-3 h-3 flex-shrink-0" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isCurrent ? "Remove from currents" : "Add to currents"}</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        onClick={toggleFavorite}
                        disabled={isFavoritePending || isNavigating}
                        className={`h-8 rounded-md transition-colors duration-200 ${isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
                      >
                        <Heart className="w-4 h-4 flex-shrink-0" />
                        {isFavorite && <Check className="w-3 h-3 flex-shrink-0" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isFavorite ? "Remove from favorites" : "Add to favorites"}</p>
                    </TooltipContent>
                  </Tooltip>

                  <DropdownMenu>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-md" disabled={isNavigating}>
                            <ListPlus className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Add to list</p>
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="center" className="w-56 rounded-md">
                      <DropdownMenuItem onClick={() => setCreateListDialogOpen(true)}>
                        New list
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {userLists.length === 0 ? (
                        <DropdownMenuItem disabled>No lists yet</DropdownMenuItem>
                      ) : (
                        userLists.map((list) => (
                          <DropdownMenuItem
                            key={list.id}
                            onClick={() => handleAddToList(list.id, list.containsAlbum)}
                            className="flex items-center justify-between"
                          >
                            <span>{list.title}</span>
                            {list.containsAlbum && <Check className="w-4 h-4 text-muted-foreground" />}
                          </DropdownMenuItem>
                        ))
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TooltipProvider>
            )}
          </div>

          {/* Tabs */}
          <Tabs value={localTab} onValueChange={setLocalTab}>
            <div className="flex justify-center mb-4">
              <TabsList>
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="currents">Currents</TabsTrigger>
                <TabsTrigger value="favorites">Favorites</TabsTrigger>
                <TabsTrigger value="lists">Lists</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="details">
              {loadingDetails ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : albumDetails?.editorialNotes ? (
                <div className="space-y-6">
                  <EditorialNotes content={albumDetails.editorialNotes} />
                  <TrackList tracks={albumDetails?.tracks} />
                </div>
              ) : (
                <TrackList tracks={albumDetails?.tracks} />
              )}
            </TabsContent>
            <TabsContent value="favorites">
              <PeopleGrid people={favoriteUsers} emptyMessage="No favorites yet" currentUserId={userId} />
            </TabsContent>
            <TabsContent value="currents">
              <PeopleGrid people={currentUsers} emptyMessage="No currents yet" currentUserId={userId} />
            </TabsContent>
            <TabsContent value="lists">
              <ListGrid lists={lists} showOwner onListClick={(listId) => navigate(`/list/${listId}`)} emptyMessage="No lists yet" />
            </TabsContent>
          </Tabs>
        </div>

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
  }

  // Desktop: 50/50 layout with square artwork
  return (
    <div className="h-full flex">
      {/* Left: Artwork - perfect square (height matches container, width = height) */}
      <div className="h-full aspect-square bg-muted flex-shrink-0">
        {album.artwork_url ? (
          <img
            src={album.artwork_url}
            alt={`${album.album_title} by ${album.artist_name}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            No cover
          </div>
        )}
      </div>

      {/* Right: Details - 50% with scroll */}
      <ScrollArea className="w-1/2 h-full">
        <div className="p-8">
          <div className="text-center mb-8">
            <p 
              className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors mb-2"
              onClick={handleArtistClick}
            >
              {album.artist_name}
            </p>
            <h1 className="text-2xl font-bold mb-2">{album.album_title}</h1>
            <p className="text-sm text-muted-foreground">{album.year || "—"}</p>

            {/* Action buttons */}
            {userId && (
              <TooltipProvider>
                <div className="flex gap-2 justify-center mt-6">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        onClick={toggleCurrent}
                        disabled={isCurrentPending || isNavigating}
                        className={`h-8 rounded-md transition-colors duration-200 ${isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
                      >
                        <Headphones className="w-4 h-4 flex-shrink-0" />
                        {isCurrent && <Check className="w-3 h-3 flex-shrink-0" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isCurrent ? "Remove from currents" : "Add to currents"}</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        onClick={toggleFavorite}
                        disabled={isFavoritePending || isNavigating}
                        className={`h-8 rounded-md transition-colors duration-200 ${isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"}`}
                      >
                        <Heart className="w-4 h-4 flex-shrink-0" />
                        {isFavorite && <Check className="w-3 h-3 flex-shrink-0" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{isFavorite ? "Remove from favorites" : "Add to favorites"}</p>
                    </TooltipContent>
                  </Tooltip>

                  <DropdownMenu>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-md" disabled={isNavigating}>
                            <ListPlus className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Add to list</p>
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="center" className="w-56 rounded-md">
                      <DropdownMenuItem onClick={() => setCreateListDialogOpen(true)}>
                        New list
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {userLists.length === 0 ? (
                        <DropdownMenuItem disabled>No lists yet</DropdownMenuItem>
                      ) : (
                        userLists.map((list) => (
                          <DropdownMenuItem
                            key={list.id}
                            onClick={() => handleAddToList(list.id, list.containsAlbum)}
                            className="flex items-center justify-between"
                          >
                            <span>{list.title}</span>
                            {list.containsAlbum && <Check className="w-4 h-4 text-muted-foreground" />}
                          </DropdownMenuItem>
                        ))
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TooltipProvider>
            )}
          </div>

          {/* Tabs */}
          <Tabs value={localTab} onValueChange={setLocalTab}>
            <div className="flex justify-center mb-6">
              <TabsList>
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="currents">Currents</TabsTrigger>
                <TabsTrigger value="favorites">Favorites</TabsTrigger>
                <TabsTrigger value="lists">Lists</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="details">
              {loadingDetails ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : albumDetails?.editorialNotes ? (
                <div className="space-y-6">
                  <EditorialNotes content={albumDetails.editorialNotes} />
                  <TrackList tracks={albumDetails?.tracks} />
                </div>
              ) : (
                <TrackList tracks={albumDetails?.tracks} />
              )}
            </TabsContent>
            <TabsContent value="favorites">
              <PeopleGrid people={favoriteUsers} emptyMessage="No favorites yet" currentUserId={userId} />
            </TabsContent>
            <TabsContent value="currents">
              <PeopleGrid people={currentUsers} emptyMessage="No currents yet" currentUserId={userId} />
            </TabsContent>
            <TabsContent value="lists">
              <ListGrid lists={lists} showOwner onListClick={(listId) => navigate(`/list/${listId}`)} emptyMessage="No lists yet" />
            </TabsContent>
          </Tabs>
        </div>
      </ScrollArea>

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

export default AlbumContent;
