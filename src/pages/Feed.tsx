import { GRID_CLASSES } from "@/lib/grid-classes";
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
  } | null;
  listAlbumCount?: number;
  listArtworkUrl?: string | null;
}

interface TabState {
  items: Activity[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  initialised: boolean;
}

const PAGE_SIZE = 30;
const INITIAL_BATCH = 30;

const TAB_TYPES: Record<string, string[]> = {
  currents: ["current"],
  favorites: ["favorite"],
  lists: ["list_add", "list_create"],
};

const Feed = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [initLoading, setInitLoading] = useState(true);
  const showLoader = useStableLoading(initLoading);
  const [userId, setUserId] = useState<string | null>(null);
  const [hasFollows, setHasFollows] = useState(false);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("currents");

  const [tabs, setTabs] = useState<Record<string, TabState>>({
    currents: { items: [], loading: true, loadingMore: false, hasMore: true, initialised: false },
    favorites: { items: [], loading: true, loadingMore: false, hasMore: true, initialised: false },
    lists: { items: [], loading: true, loadingMore: false, hasMore: true, initialised: false },
  });

  const sentinelRef = useRef<HTMLDivElement>(null);

  useDocumentTitle("Feed");

  const deduplicateActivities = (items: Activity[], tabKey: string) => {
    if (tabKey === "lists") {
      const seenListIds = new Set<string>();
      return items.filter((a) => {
        if (!a.lists?.id) return false;
        if (seenListIds.has(a.lists.id)) return false;
        seenListIds.add(a.lists.id);
        return true;
      });
    }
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

  const fetchTabPage = useCallback(async (
    ids: string[], types: string[], cursor?: string
  ): Promise<Activity[]> => {
    let query = supabase
      .from("activities")
      .select(`
        *,
        profiles(id, username, avatar_url),
        albums(id, album_title, artist_name, artwork_url, slug, year),
        lists(id, title)
      `)
      .in("user_id", ids)
      .in("type", types)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    if (cursor) query = query.lt("created_at", cursor);
    const { data } = await query;
    return (data as Activity[]) || [];
  }, []);

  // Initial auth + follows check
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setInitLoading(false); return; }
      setUserId(user.id);

      const { data: followsData } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", user.id);

      if (!followsData || followsData.length === 0) {
        setHasFollows(false);
        setInitLoading(false);
        return;
      }

      setHasFollows(true);
      setFollowingIds(followsData.map((f) => f.following));
      setInitLoading(false);
    })();
  }, []);

  // Load tab data when tab becomes active or followingIds are ready
  const loadTab = useCallback(async (tabKey: string) => {
    if (followingIds.length === 0) return;

    setTabs(prev => ({
      ...prev,
      [tabKey]: { ...prev[tabKey], loading: true },
    }));

    try {
      const types = TAB_TYPES[tabKey];
      const raw = await fetchTabPage(followingIds, types);
      const deduped = deduplicateActivities(raw, tabKey);

      if (tabKey === "lists") await fetchListDetails(
        [...new Set(deduped.filter(a => a.lists?.id).map(a => a.lists!.id))]
      ).then(details => {
        deduped.forEach(a => {
          if (a.lists?.id) {
            const d = details.get(a.lists.id);
            a.listAlbumCount = d?.album_count || 0;
            a.listArtworkUrl = d?.artwork_url || null;
          }
        });
      });

      setTabs(prev => ({
        ...prev,
        [tabKey]: {
          items: deduped,
          loading: false,
          loadingMore: false,
          hasMore: raw.length === PAGE_SIZE,
          initialised: true,
        },
      }));
    } catch (error) {
      console.error(`Error loading ${tabKey}:`, error);
      setTabs(prev => ({
        ...prev,
        [tabKey]: { ...prev[tabKey], loading: false, initialised: true },
      }));
    }
  }, [followingIds, fetchTabPage]);

  // Trigger load when tab changes or follows ready
  useEffect(() => {
    if (followingIds.length === 0) return;
    if (!tabs[activeTab].initialised) {
      loadTab(activeTab);
    }
  }, [activeTab, followingIds, tabs, loadTab]);

  // Load more for current tab
  const loadMore = useCallback(async () => {
    const tab = tabs[activeTab];
    if (tab.loadingMore || !tab.hasMore || tab.items.length === 0) return;

    setTabs(prev => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], loadingMore: true },
    }));

    try {
      const cursor = tab.items[tab.items.length - 1].created_at;
      const types = TAB_TYPES[activeTab];
      const raw = await fetchTabPage(followingIds, types, cursor);
      const combined = [...tab.items, ...raw];
      const deduped = deduplicateActivities(combined, activeTab);
      const newOnly = deduped.slice(tab.items.length);

      if (activeTab === "lists" && newOnly.length > 0) {
        const listIds = [...new Set(newOnly.filter(a => a.lists?.id).map(a => a.lists!.id))];
        if (listIds.length > 0) {
          const details = await fetchListDetails(listIds);
          newOnly.forEach(a => {
            if (a.lists?.id) {
              const d = details.get(a.lists.id);
              a.listAlbumCount = d?.album_count || 0;
              a.listArtworkUrl = d?.artwork_url || null;
            }
          });
        }
      }

      setTabs(prev => ({
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          items: [...prev[activeTab].items, ...newOnly],
          loadingMore: false,
          hasMore: raw.length === PAGE_SIZE,
        },
      }));
    } catch (error) {
      console.error("Error loading more:", error);
      setTabs(prev => ({
        ...prev,
        [activeTab]: { ...prev[activeTab], loadingMore: false },
      }));
    }
  }, [tabs, activeTab, followingIds, fetchTabPage]);

  // Infinite scroll observer
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || initLoading) return;

    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [initLoading, loadMore]);

  if (initLoading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const currentParam = searchParams.get("tab");
  if (currentParam === "featured") {
    return <div className="py-8 text-center text-muted-foreground">Soon</div>;
  }

  if (!hasFollows) {
    return <div className="py-8 text-center text-muted-foreground">Follow people to see activity in your feed</div>;
  }

  const renderGrid = (tabKey: string) => {
    const tab = tabs[tabKey];

    if (tab.loading) {
      return (
        <div className="py-8 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (tab.items.length === 0) {
      return <div className="py-8 text-center text-muted-foreground">No activity yet</div>;
    }

    return (
      <div className={GRID_CLASSES}>
        {tab.items.map((activity, index) => {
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
        })}
      </div>
    );
  };

  return (
    <div>
      <Tabs
        defaultValue="currents"
        onValueChange={(v) => setActiveTab(v)}
      >
        <div className="flex justify-center mb-6">
          <ProfileTabsList />
        </div>

        <TabsContent value="currents">{renderGrid("currents")}</TabsContent>
        <TabsContent value="favorites">{renderGrid("favorites")}</TabsContent>
        <TabsContent value="lists">{renderGrid("lists")}</TabsContent>
      </Tabs>

      <div ref={sentinelRef} className="py-4 flex justify-center">
        {tabs[activeTab].loadingMore && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
      </div>
    </div>
  );
};

export default Feed;
