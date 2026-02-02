import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ListPlus } from "lucide-react";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { fetchListDetails } from "@/lib/list-utils";
import FeedAlbumTile from "@/components/FeedAlbumTile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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
  const [searchParams] = useSearchParams();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [hasFollows, setHasFollows] = useState(false);
  const navigate = useNavigate();
  const showLoader = useStableLoading(loading);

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
        const seenListIds = new Set<string>();
        const seenAlbumActivityKeys = new Set<string>();

        const deduplicatedActivities = (activitiesData as Activity[]).filter((activity) => {
          if ((activity.type === "list_add" || activity.type === "list_create") && activity.lists?.id) {
            if (seenListIds.has(activity.lists.id)) return false;
            seenListIds.add(activity.lists.id);
            return true;
          }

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

  // Get album activities (currents + favorites combined)
  const albumActivities = activities.filter(
    (a) => (a.type === "current" || a.type === "favorite") && a.albums
  );

  const listActivities = activities.filter(
    (a) => (a.type === "list_add" || a.type === "list_create") && a.lists
  );

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const renderEmptyState = (message: string) => (
    <div className="py-16 text-center text-muted-foreground">
      {message}
    </div>
  );

  const handleListClick = (listId: string) => (e: React.MouseEvent) => {
    if ((e as React.MouseEvent).metaKey || (e as React.MouseEvent).ctrlKey) return;
    e.preventDefault();
    navigate(`/list/${listId}`);
  };

  const handleAvatarClick = (username: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/u/${username}`);
  };

  const currentTab = searchParams.get("tab");

  // Featured tab placeholder
  if (currentTab === "featured") {
    return (
      <div className="py-16 text-center text-muted-foreground">
        Nada nada enchilada
      </div>
    );
  }

  return (
    <div>
      {!hasFollows ? (
        renderEmptyState("Follow people to see activity in your feed")
      ) : albumActivities.length === 0 && listActivities.length === 0 ? (
        renderEmptyState("No activity from people you follow yet")
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {/* Album tiles */}
          {albumActivities.map((activity) => (
            <FeedAlbumTile
              key={activity.id}
              albumId={activity.albums!.id}
              albumTitle={activity.albums!.album_title}
              artistName={activity.albums!.artist_name}
              year={activity.albums!.year}
              artworkUrl={activity.albums!.artwork_url}
              slug={activity.albums!.slug}
              username={activity.profiles.username}
              userAvatarUrl={activity.profiles.avatar_url}
              userId={activity.profiles.id}
            />
          ))}

          {/* List tiles */}
          {listActivities.map((activity) => (
            <a
              key={activity.id}
              href={`/list/${activity.lists!.id}`}
              onClick={handleListClick(activity.lists!.id)}
              className="block group"
            >
              <div className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14 transition-colors duration-300 group-hover:bg-tile-surface/80">
                <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
                  {activity.listArtworkUrl ? (
                    <img
                      src={activity.listArtworkUrl}
                      alt={activity.lists?.title || "List"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-background flex items-center justify-center text-muted-foreground">
                      <ListPlus className="w-12 h-12" />
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-start justify-between gap-2 pt-3 px-1">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{activity.lists?.title}</p>
                  <p className="text-sm text-muted-foreground truncate">
                    {activity.listAlbumCount} {activity.listAlbumCount === 1 ? 'album' : 'albums'}
                  </p>
                </div>
                <button
                  onClick={handleAvatarClick(activity.profiles.username)}
                  className="flex-shrink-0 hover:opacity-80 transition-opacity"
                >
                  <Avatar className="w-8 h-8">
                    {activity.profiles.avatar_url && <AvatarImage src={activity.profiles.avatar_url} />}
                    <AvatarFallback className="text-xs">
                      {activity.profiles.username?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;
