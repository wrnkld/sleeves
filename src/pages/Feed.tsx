import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { fetchListDetails } from "@/lib/list-utils";
import AlbumTile from "@/components/AlbumTile";
import ListTile from "@/components/ListTile";
import { Loader2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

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

const PAGE_SIZE = 30;
const INITIAL_BATCH = 30;

const Feed = () => {
  const [searchParams] = useSearchParams();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [hasFollows, setHasFollows] = useState(false);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const navigate = useNavigate();
  const showLoader = useStableLoading(loading);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useDocumentTitle("Feed");

  const deduplicateActivities = (items: Activity[]) => {
    const seenListIds = new Set<string>();
    const seenAlbumActivityKeys = new Set<string>();
    return items.filter((activity) => {
      if ((activity.type === "list_add" || activity.type === "list_create") && activity.lists?.id) {
        if (seenListIds.has(activity.lists.id)) return false;
        seenListIds.add(activity.lists.id);
        return true;
      }
      if (activity.type === "current" || activity.type === "favorite") {
        const albumId = activity.album_id ?? activity.albums?.id;
        if (albumId) {
          const key = `${activity.type}:${activity.user_id}:${albumId}`;
          if (seenAlbumActivityKeys.has(key)) return false;
          seenAlbumActivityKeys.add(key);
        }
      }
      return true;
    });
  };

  const enrichListDetails = async (items: Activity[]) => {
    const listIds = [...new Set(items.filter((a) => a.lists?.id).map((a) => a.lists!.id))];
    if (listIds.length === 0) return;
    const listDetails = await fetchListDetails(listIds);
    items.forEach((activity) => {
      if (activity.lists?.id) {
        const details = listDetails.get(activity.lists.id);
        activity.listAlbumCount = details?.album_count || 0;
        activity.listArtworkUrl = details?.artwork_url || null;
      }
    });
  };

  const fetchPage = useCallback(async (ids: string[], cursor?: string): Promise<Activity[]> => {
    let query = supabase
      .from("activities")
      .select(`
        *,
        profiles(id, username, avatar_url),
        albums(id, album_title, artist_name, artwork_url, slug, year),
        lists(id, title)
      `)
      .in("user_id", ids)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    if (cursor) {
      query = query.lt("created_at", cursor);
    }

    const { data } = await query;
    return (data as Activity[]) || [];
  }, []);

  const loadFeed = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      setUserId(user.id);

      const { data: followsData } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", user.id);

      if (!followsData || followsData.length === 0) {
        setHasFollows(false);
        setLoading(false);
        return;
      }

      setHasFollows(true);
      const ids = followsData.map((f) => f.following);
      setFollowingIds(ids);

      const raw = await fetchPage(ids);
      const deduped = deduplicateActivities(raw);
      await enrichListDetails(deduped);

      setActivities(deduped);
      setHasMore(raw.length === PAGE_SIZE);
    } catch (error) {
      console.error("Error loading feed:", error);
    } finally {
      setLoading(false);
    }
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || activities.length === 0) return;
    setLoadingMore(true);
    try {
      const cursor = activities[activities.length - 1].created_at;
      const raw = await fetchPage(followingIds, cursor);
      const newOnly = deduplicateActivities([...activities, ...raw]).slice(activities.length);
      await enrichListDetails(newOnly);
      setActivities(prev => [...prev, ...newOnly]);
      setHasMore(raw.length === PAGE_SIZE);
    } catch (error) {
      console.error("Error loading more:", error);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, activities, followingIds, fetchPage]);

  useEffect(() => { loadFeed(); }, [loadFeed]);

  // Infinite scroll observer
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || loading) return;

    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loading, loadMore]);

  const allDisplayable = activities.filter(
    (a) =>
      ((a.type === "current" || a.type === "favorite") && a.albums) ||
      ((a.type === "list_add" || a.type === "list_create") && a.lists)
  );

  const currentsActivities = allDisplayable.filter((a) => a.type === "current");
  const favoritesActivities = allDisplayable.filter((a) => a.type === "favorite");
  const listsActivities = allDisplayable.filter(
    (a) => a.type === "list_add" || a.type === "list_create"
  );

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const currentTab = searchParams.get("tab");
  if (currentTab === "featured") {
    return <div className="py-8 text-center text-muted-foreground">Soon</div>;
  }

  if (!hasFollows) {
    return <div className="py-8 text-center text-muted-foreground">Follow people to see activity in your feed</div>;
  }

  const renderGrid = (items: Activity[]) => {
    if (items.length === 0) {
      return <div className="py-8 text-center text-muted-foreground col-span-full">No activity yet</div>;
    }
    return items.map((activity, index) => {
      const isAlbum = (activity.type === "current" || activity.type === "favorite") && activity.albums;
      return (
        <div
          key={activity.id}
          className="opacity-0 animate-fade-in-up"
          style={{
            animationDelay: index < INITIAL_BATCH ? `${Math.min(index, 11) * 50}ms` : "0ms",
            animationFillMode: "forwards",
          }}
        >
          {isAlbum ? (
            <AlbumTile
              albumId={activity.albums!.id}
              albumTitle={activity.albums!.album_title}
              artistName={activity.albums!.artist_name}
              year={activity.albums!.year}
              artworkUrl={activity.albums!.artwork_url}
              slug={activity.albums!.slug}
              showUser
              username={activity.profiles.username}
              userAvatarUrl={activity.profiles.avatar_url}
              userId={activity.profiles.id}
            />
          ) : (
            <ListTile
              id={activity.lists!.id}
              title={activity.lists!.title}
              artworkUrl={activity.listArtworkUrl}
              albumCount={activity.listAlbumCount}
              showUser
              ownerUsername={activity.profiles.username}
              userAvatarUrl={activity.profiles.avatar_url}
              userId={activity.profiles.id}
            />
          )}
        </div>
      );
    });
  };

  return (
    <div>
      <Tabs defaultValue="currents">
        <TabsList className="gap-1 mb-6">
          <TabsTrigger value="currents">Currents</TabsTrigger>
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
          <TabsTrigger value="lists">Lists</TabsTrigger>
        </TabsList>

        <TabsContent value="currents">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
            {renderGrid(currentsActivities)}
          </div>
        </TabsContent>

        <TabsContent value="favorites">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
            {renderGrid(favoritesActivities)}
          </div>
        </TabsContent>

        <TabsContent value="lists">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
            {renderGrid(listsActivities)}
          </div>
        </TabsContent>
      </Tabs>

      {/* Infinite scroll sentinel */}
      <div ref={sentinelRef} className="py-4 flex justify-center">
        {loadingMore && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
      </div>
    </div>
  );
};

export default Feed;
