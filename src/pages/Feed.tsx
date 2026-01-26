import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import AlbumCard from "@/components/AlbumCard";
import ListCard from "@/components/ListCard";
import PeopleGrid from "@/components/PeopleGrid";
import { fetchListDetails } from "@/lib/list-utils";

interface NewUser {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface Activity {
  id: string;
  type: string;
  created_at: string;
  user_id: string;
  album_id: string | null;
  rating?: number | null;
  profiles: {
    username: string;
    avatar_url?: string | null;
    id: string;
  };
  albums?: {
    id: string;
    album_title: string;
    artist_name: string;
    artwork_url: string | null;
    slug: string;
    year?: number | null;
  } | null;
  lists?: {
    id: string;
    title: string;
  } | null;
  listAlbumCount?: number;
  listArtworkUrl?: string | null;
}

const Feed = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [albumStatuses, setAlbumStatuses] = useState<Map<string, { isFavorite: boolean; isCurrent: boolean }>>(new Map());
  const [newUsers, setNewUsers] = useState<NewUser[]>([]);
  const [hasFollows, setHasFollows] = useState(false);
  const navigate = useNavigate();
  const showLoader = useStableLoading(loading);

  const currentTab = searchParams.get("tab") || "";

  useDocumentTitle("Feed");

  const loadFeed = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: followsData } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", user.id);

      // Always fetch users for the People tab
      const { data: usersData } = await supabase
        .from("profiles")
        .select("id, username, first_name, last_name, avatar_url")
        .neq("id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      
      if (usersData) {
        setNewUsers(usersData);
      }

      if (!followsData || followsData.length === 0) {
        setHasFollows(false);
        setLoading(false);
        return;
      }

      setHasFollows(true);

      const followingIds = followsData.map((f) => f.following);

      const { data: activitiesData } = await supabase
        .from("activities")
        .select(`
          *,
          profiles(id, username, avatar_url),
          albums(id, album_title, artist_name, artwork_url, slug, year),
          lists(id, title)
        `)
        .in("user_id", followingIds)
        .order("created_at", { ascending: false })
        .limit(100);

      if (activitiesData) {
        // Deduplicate (feed is ordered newest → oldest):
        // - Keep only the most recent list activity per list
        // - Keep only the most recent current/favorite activity per (user, album, type)
        const seenListIds = new Set<string>();
        const seenAlbumActivityKeys = new Set<string>();

        const deduplicatedActivities = (activitiesData as Activity[]).filter((activity) => {
          // Lists: one tile per list
          if ((activity.type === "list_add" || activity.type === "list_create") && activity.lists?.id) {
            if (seenListIds.has(activity.lists.id)) return false;
            seenListIds.add(activity.lists.id);
            return true;
          }

          // Albums: avoid duplicates when someone toggles on/off/on
          if ((activity.type === "current" || activity.type === "favorite")) {
            const albumId = activity.album_id ?? activity.albums?.id;
            if (albumId) {
              const key = `${activity.type}:${activity.user_id}:${albumId}`;
              if (seenAlbumActivityKeys.has(key)) return false;
              seenAlbumActivityKeys.add(key);
            }
          }

          return true;
        });

        // Fetch album counts and artwork for list activities using batch utility
        const listIds = [...new Set(
          deduplicatedActivities
            .filter((a) => a.lists?.id)
            .map((a) => a.lists!.id)
        )];

        if (listIds.length > 0) {
          const listDetails = await fetchListDetails(listIds);

          deduplicatedActivities.forEach((activity) => {
            if (activity.lists?.id) {
              const details = listDetails.get(activity.lists.id);
              activity.listAlbumCount = details?.album_count || 0;
              activity.listArtworkUrl = details?.artwork_url || null;
            }
          });
        }

        setActivities(deduplicatedActivities);

        // Fetch current user's statuses for album activities
        const albumIds = [...new Set(
          deduplicatedActivities
            .filter(a => a.albums?.id)
            .map(a => a.albums!.id)
        )];

        if (albumIds.length > 0) {
          const { data: statusData } = await supabase
            .from("statuses")
            .select("album_id, type")
            .eq("user_id", user.id)
            .in("album_id", albumIds);

          const statusMap = new Map<string, { isFavorite: boolean; isCurrent: boolean }>();
          albumIds.forEach(id => statusMap.set(id, { isFavorite: false, isCurrent: false }));
          
          statusData?.forEach(s => {
            const existing = statusMap.get(s.album_id) || { isFavorite: false, isCurrent: false };
            if (s.type === "favorite") existing.isFavorite = true;
            if (s.type === "current") existing.isCurrent = true;
            statusMap.set(s.album_id, existing);
          });

          setAlbumStatuses(statusMap);
        }

      }
    } catch (error) {
      console.error("Error loading feed:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleToggleFavorite = async (albumId: string): Promise<boolean> => {
    if (!userId) {
      toast.error("Please sign in to add favorites");
      return false;
    }

    const status = albumStatuses.get(albumId) ?? { isFavorite: false, isCurrent: false };
    const isFavorite = status.isFavorite;

    try {
      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "favorite");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: albumId, type: "favorite" });
        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: albumId, type: "favorite" });
      }
      
      setAlbumStatuses(prev => {
        const newMap = new Map(prev);
        newMap.set(albumId, { ...status, isFavorite: !isFavorite });
        return newMap;
      });
      return true;
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error("Failed to update favorite");
      return false;
    }
  };

  const handleToggleCurrent = async (albumId: string): Promise<boolean> => {
    if (!userId) {
      toast.error("Please sign in to add to currents");
      return false;
    }

    const status = albumStatuses.get(albumId) ?? { isFavorite: false, isCurrent: false };
    const isCurrent = status.isCurrent;

    try {
      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "current");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: albumId, type: "current" });
        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: albumId, type: "current" });
      }
      
      setAlbumStatuses(prev => {
        const newMap = new Map(prev);
        newMap.set(albumId, { ...status, isCurrent: !isCurrent });
        return newMap;
      });
      return true;
    } catch (error) {
      console.error("Error toggling current:", error);
      toast.error("Failed to update current");
      return false;
    }
  };

  // Filter activities by type (must be before early returns to avoid hook order issues)
  const dedupeByAlbum = (items: Activity[]) => {
    const seen = new Set<string>();
    return items.filter((a) => {
      const albumId = a.album_id ?? a.albums?.id;
      if (!albumId) return true;
      const key = `${a.type}:${a.user_id}:${albumId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const currentActivities = dedupeByAlbum(
    activities.filter((a) => a.type === "current" && a.albums),
  );
  const favoriteActivities = dedupeByAlbum(
    activities.filter((a) => a.type === "favorite" && a.albums),
  );
  const listActivities = activities.filter(
    (a) => (a.type === "list_add" || a.type === "list_create") && a.lists,
  );

  const updateTab = (newTab: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set("tab", newTab);
      return next;
    });
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const renderEmptyState = (message: string) => (
    <div className="py-8 text-center text-muted-foreground">
      {message}
    </div>
  );

  // Default to "people" tab for new users, "currents" for those with follows
  const defaultTab = hasFollows ? "currents" : "people";
  const activeTab = currentTab || defaultTab;

  return (
    <div className="p-8">
      <Tabs value={activeTab} onValueChange={updateTab} className="w-full">
        <div className="flex justify-center mb-6">
          <TabsList>
            <TabsTrigger value="currents">Currents</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
            <TabsTrigger value="people">People</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="currents">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their currents")
          ) : currentActivities.length === 0 ? (
            renderEmptyState("No current albums from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {currentActivities.map((activity) => {
                const albumId = activity.albums?.id;
                const status = albumId ? albumStatuses.get(albumId) : null;
                
                return (
                  <AlbumCard
                    key={activity.id}
                    id={albumId || ""}
                    title={activity.albums?.album_title || ""}
                    artistName={activity.albums?.artist_name || ""}
                    year={activity.albums?.year ?? undefined}
                    coverUrl={activity.albums?.artwork_url || undefined}
                    href={activity.albums ? `/album/${activity.albums.slug}` : undefined}
                    onClick={() => activity.albums && navigate(`/album/${activity.albums.slug}`)}
                    footer={<span className="text-xs md:text-sm text-muted-foreground truncate">{activity.profiles.username}</span>}
                    showQuickActions={!!userId}
                    isFavorite={status?.isFavorite}
                    isCurrent={status?.isCurrent}
                    onToggleFavorite={handleToggleFavorite}
                    onToggleCurrent={handleToggleCurrent}
                    userId={userId || undefined}
                  />
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="favorites">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their favorites")
          ) : favoriteActivities.length === 0 ? (
            renderEmptyState("No favorite albums from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {favoriteActivities.map((activity) => {
                const albumId = activity.albums?.id;
                const status = albumId ? albumStatuses.get(albumId) : null;
                
                return (
                  <AlbumCard
                    key={activity.id}
                    id={albumId || ""}
                    title={activity.albums?.album_title || ""}
                    artistName={activity.albums?.artist_name || ""}
                    year={activity.albums?.year ?? undefined}
                    coverUrl={activity.albums?.artwork_url || undefined}
                    href={activity.albums ? `/album/${activity.albums.slug}` : undefined}
                    onClick={() => activity.albums && navigate(`/album/${activity.albums.slug}`)}
                    footer={<span className="text-xs md:text-sm text-muted-foreground truncate">{activity.profiles.username}</span>}
                    showQuickActions={!!userId}
                    isFavorite={status?.isFavorite}
                    isCurrent={status?.isCurrent}
                    onToggleFavorite={handleToggleFavorite}
                    onToggleCurrent={handleToggleCurrent}
                    userId={userId || undefined}
                  />
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="lists">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their lists")
          ) : listActivities.length === 0 ? (
            renderEmptyState("No lists from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {listActivities.map((activity) => (
                <ListCard
                  key={activity.id}
                  id={activity.lists?.id || ""}
                  title={activity.lists?.title || ""}
                  artworkUrl={activity.listArtworkUrl}
                  albumCount={activity.listAlbumCount}
                  ownerUsername={activity.profiles.username}
                  href={activity.lists ? `/list/${activity.lists.id}` : undefined}
                  onClick={() => activity.lists && navigate(`/list/${activity.lists.id}`)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="people">
          <PeopleGrid 
            people={newUsers} 
            emptyMessage="No users yet" 
            currentUserId={userId}
            onFollowChange={loadFeed}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Feed;
