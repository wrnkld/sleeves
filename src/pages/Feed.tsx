import { GRID_CLASSES } from "@/lib/grid-classes";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { fetchListDetails } from "@/lib/list-utils";
import AlbumTile from "@/components/AlbumTile";
import ListTile from "@/components/ListTile";
import { Loader2 } from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import ProfileTabsList from "@/components/ProfileTabsList";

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
    slug: string;
  } | null;
  listAlbumCount?: number;
  listArtworkUrl?: string | null;
}

const PAGE_SIZE = 30;
const INITIAL_BATCH = 30;

const Feed = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasFollows, setHasFollows] = useState(false);
  const [followingIds, setFollowingIds] = useState<string[]>([]);

  const tabParam = searchParams.get("tab");
  const activeTab = tabParam === "favorites" || tabParam === "lists" ? tabParam : "currents";

  const setActiveTab = (tab: string) => {
    if (tab === "currents") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };
  const showLoader = useStableLoading(loading);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Per-tab data
  const [currents, setCurrents] = useState<Activity[]>([]);
  const [favorites, setFavorites] = useState<Activity[]>([]);
  const [lists, setLists] = useState<Activity[]>([]);
  const [hasMoreByTab, setHasMoreByTab] = useState({ currents: true, favorites: true, lists: true });

  useDocumentTitle("Feed");

  const dedupeAlbumActivities = (items: Activity[]) => {
    const seen = new Set<string>();
    return items.filter((a) => {
      const albumId = a.album_id ?? a.albums?.id;
      if (!albumId) return false;
      const key = `${a.type}:${a.user_id}:${albumId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const dedupeListActivities = (items: Activity[]) => {
    const seen = new Set<string>();
    return items.filter((a) => {
      if (!a.lists?.id) return false;
      if (seen.has(a.lists.id)) return false;
      seen.add(a.lists.id);
      return true;
    });
  };

  const fetchByTypes = useCallback(async (
    ids: string[], types: string[], cursor?: string
  ): Promise<Activity[]> => {
    let query = supabase
      .from("activities")
      .select(`
        *,
        profiles(id, username, avatar_url),
        albums(id, album_title, artist_name, artwork_url, slug, year),
        lists(id, title, slug)
      `)
      .in("user_id", ids)
      .in("type", types)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    if (cursor) query = query.lt("created_at", cursor);
    const { data } = await query;
    return (data as Activity[]) || [];
  }, []);

  const enrichLists = async (items: Activity[]) => {
    const listIds = [...new Set(items.filter(a => a.lists?.id).map(a => a.lists!.id))];
    if (listIds.length === 0) return;
    const details = await fetchListDetails(listIds);
    items.forEach(a => {
      if (a.lists?.id) {
        const d = details.get(a.lists.id);
        a.listAlbumCount = d?.album_count || 0;
        a.listArtworkUrl = d?.artwork_url || null;
      }
    });
  };

  // Load all three tabs in parallel on mount
  const { userId } = useAuth();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!userId) { setLoading(false); return; }

      // The follows table is readable only by the `authenticated` role, so a
      // request that races session hydration comes back as an error rather than
      // an empty set. Retry briefly instead of showing the empty state.
      let followsData: { following: string }[] | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data, error } = await supabase
          .from("follows")
          .select("following")
          .eq("follower", userId);

        if (cancelled) return;
        if (!error) { followsData = data ?? []; break; }
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }

      if (cancelled) return;

      if (!followsData || followsData.length === 0) {
        setHasFollows(false);
        setLoading(false);
        return;
      }

      setHasFollows(true);
      const ids = followsData.map(f => f.following);
      setFollowingIds(ids);


      // Fetch all three tabs in parallel
      const [rawCurrents, rawFavorites, rawLists] = await Promise.all([
        fetchByTypes(ids, ["current"]),
        fetchByTypes(ids, ["favorite"]),
        fetchByTypes(ids, ["list_add", "list_create"]),
      ]);

      const dedupedCurrents = dedupeAlbumActivities(rawCurrents);
      const dedupedFavorites = dedupeAlbumActivities(rawFavorites);
      const dedupedLists = dedupeListActivities(rawLists);

      await enrichLists(dedupedLists);

      setCurrents(dedupedCurrents);
      setFavorites(dedupedFavorites);
      setLists(dedupedLists);
      setHasMoreByTab({
        currents: rawCurrents.length === PAGE_SIZE,
        favorites: rawFavorites.length === PAGE_SIZE,
        lists: rawLists.length === PAGE_SIZE,
      });
      setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [fetchByTypes, userId]);


  const getActiveItems = () => {
    if (activeTab === "currents") return currents;
    if (activeTab === "favorites") return favorites;
    return lists;
  };

  const loadMore = useCallback(async () => {
    const items = getActiveItems();
    if (loadingMore || !hasMoreByTab[activeTab as keyof typeof hasMoreByTab] || items.length === 0) return;
    setLoadingMore(true);

    try {
      const cursor = items[items.length - 1].created_at;
      const types = activeTab === "currents" ? ["current"] 
        : activeTab === "favorites" ? ["favorite"] 
        : ["list_add", "list_create"];

      const raw = await fetchByTypes(followingIds, types, cursor);

      let appendedCount = 0;
      if (activeTab === "lists") {
        const combined = dedupeListActivities([...items, ...raw]);
        const newOnly = combined.slice(items.length);
        appendedCount = newOnly.length;
        await enrichLists(newOnly);
        // Stamp created_at onto deduped items so cursor still advances even if
        // all new rows collapsed into existing list entries.
        if (appendedCount === 0 && raw.length > 0) {
          setLists(prev => {
            if (prev.length === 0) return prev;
            const last = { ...prev[prev.length - 1], created_at: raw[raw.length - 1].created_at };
            return [...prev.slice(0, -1), last];
          });
        } else {
          setLists(prev => [...prev, ...newOnly]);
        }
      } else {
        const combined = dedupeAlbumActivities([...items, ...raw]);
        const newOnly = combined.slice(items.length);
        appendedCount = newOnly.length;
        const updater = (prev: Activity[]) => {
          if (appendedCount === 0 && raw.length > 0 && prev.length > 0) {
            const last = { ...prev[prev.length - 1], created_at: raw[raw.length - 1].created_at };
            return [...prev.slice(0, -1), last];
          }
          return [...prev, ...newOnly];
        };
        if (activeTab === "currents") setCurrents(updater);
        else setFavorites(updater);
      }

      setHasMoreByTab(prev => ({ ...prev, [activeTab]: raw.length === PAGE_SIZE }));
    } catch (error) {
      console.error("Error loading more:", error);
    } finally {
      setLoadingMore(false);
    }
  }, [activeTab, loadingMore, hasMoreByTab, currents, favorites, lists, followingIds, fetchByTypes]);

  // Infinite scroll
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

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const currentParam = searchParams.get("tab");
  if (currentParam === "featured") {
    return <div className="py-8 text-center text-muted-foreground">Soon</div>;
  }

  if (!hasFollows) {
    return <div className="py-8 text-center text-muted-foreground">Follow people to see activity in your feed</div>;
  }

  const renderGrid = (items: Activity[]) => {
    if (items.length === 0) {
      return <div className="py-8 text-center text-muted-foreground">No activity yet</div>;
    }

    return (
      <div className={GRID_CLASSES}>
        {items.map((activity, index) => {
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
                  slug={activity.lists!.slug}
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
        })}
      </div>
    );
  };

  return (
    <div>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex justify-center mb-4">
          <ProfileTabsList />
        </div>

        <TabsContent value="currents">{renderGrid(currents)}</TabsContent>
        <TabsContent value="favorites">{renderGrid(favorites)}</TabsContent>
        <TabsContent value="lists">{renderGrid(lists)}</TabsContent>
      </Tabs>

      <div ref={sentinelRef} className="py-4 flex justify-center">
        {loadingMore && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
      </div>
    </div>
  );
};

export default Feed;
