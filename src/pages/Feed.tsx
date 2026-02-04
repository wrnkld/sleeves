import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { fetchListDetails } from "@/lib/list-utils";
import AlbumTile from "@/components/AlbumTile";
import ListTile from "@/components/ListTile";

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
    <div className="py-8 text-center text-muted-foreground">
      {message}
    </div>
  );

  const currentTab = searchParams.get("tab");

  // Featured tab placeholder
  if (currentTab === "featured") {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Soon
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
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1920px]:grid-cols-5 min-[2560px]:grid-cols-6 gap-6">
          {/* Album tiles */}
          {albumActivities.map((activity, index) => (
            <div
              key={activity.id}
              className="opacity-0 animate-fade-in-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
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
            </div>
          ))}

          {/* List tiles */}
          {listActivities.map((activity, index) => (
            <div
              key={activity.id}
              className="opacity-0 animate-fade-in-up"
              style={{ animationDelay: `${(albumActivities.length + index) * 50}ms` }}
            >
              <ListTile
                id={activity.lists!.id}
                title={activity.lists!.title}
                artworkUrl={activity.listArtworkUrl}
                albumCount={activity.listAlbumCount}
                showUser
                ownerUsername={activity.profiles.username}
                userAvatarUrl={activity.profiles.avatar_url}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;
