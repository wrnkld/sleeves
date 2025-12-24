import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Headphones, ListPlus } from "lucide-react";
import AlbumCardActions from "@/components/AlbumCardActions";
import { ContextMenuTrigger } from "@/components/ui/context-menu";

interface Activity {
  id: string;
  type: string;
  created_at: string;
  profiles: {
    username: string;
  };
  albums?: {
    id: string;
    album_title: string;
    artist_name: string;
    artwork_url: string | null;
    slug: string;
  } | null;
  lists?: {
    id: string;
    title: string;
  } | null;
}

/**
 * Gets the display label and icon for an activity type.
 * Used to show what action a user took in the activity feed.
 */
const getActivityDisplay = (activity: Activity): { label: string; icon: React.ReactNode } => {
  switch (activity.type) {
    case "current":
      return { label: "Current", icon: <Headphones className="w-4 h-4" /> };
    case "favorite":
      return { label: "Favorite", icon: <Heart className="w-4 h-4" /> };
    case "review":
      return { label: "★★★★★", icon: null };
    case "list_add":
    case "list_create":
      return { label: activity.lists?.title || "List", icon: <ListPlus className="w-4 h-4" /> };
    default:
      return { label: activity.type, icon: null };
  }
};

/**
 * Feed page component showing activity from followed users.
 * 
 * Activity types shown:
 * - Favorite: User favorited an album
 * - Current: User marked album as currently listening
 * - Review: User reviewed an album
 * - List operations: User created or added to a list
 * 
 * Activities are deduplicated (only most recent per list shown).
 */
const Feed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadFeed = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: followsData } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", user.id);

      if (!followsData || followsData.length === 0) {
        setLoading(false);
        return;
      }

      const followingIds = followsData.map((f) => f.following);

      const { data: activitiesData } = await supabase
        .from("activities")
        .select(`
          *,
          profiles(username),
          albums(id, album_title, artist_name, artwork_url, slug),
          lists(id, title)
        `)
        .in("user_id", followingIds)
        .order("created_at", { ascending: false })
        .limit(50);

      if (activitiesData) {
        // Deduplicate: keep only the most recent activity per list
        const seenListIds = new Set<string>();
        const deduplicatedActivities = (activitiesData as Activity[]).filter(activity => {
          if (activity.type === "list_add" || activity.type === "list_create") {
            if (activity.lists?.id) {
              if (seenListIds.has(activity.lists.id)) {
                return false;
              }
              seenListIds.add(activity.lists.id);
            }
          }
          return true;
        });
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

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="p-8">
      {activities.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">
          Follow people to see activity
        </p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
          {activities.filter(a => a.albums || a.lists).map((activity) => {
            const handleActivityClick = () => {
              if (activity.type === "list_add" || activity.type === "list_create") {
                if (activity.lists) {
                  navigate(`/list/${activity.lists.id}`);
                }
              } else if (activity.type === "favorite" && activity.albums) {
                navigate(`/album/${activity.albums.slug}`);
              } else if (activity.type === "current" && activity.albums) {
                navigate(`/album/${activity.albums.slug}`);
              } else if (activity.type === "review" && activity.albums) {
                navigate(`/album/${activity.albums.slug}?tab=reviews`);
              } else if (activity.albums) {
                navigate(`/album/${activity.albums.slug}`);
              }
            };

            const isListActivity = activity.type === "list_add" || activity.type === "list_create";

            const cardContent = (
              <div
                className="group relative cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
                onClick={handleActivityClick}
              >
                <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
                  {activity.albums?.artwork_url ? (
                    <img
                      src={activity.albums.artwork_url}
                      alt={activity.albums.album_title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted" />
                  )}
                </div>
                <div className="space-y-1 text-center">
                  <p className="text-xs md:text-sm text-muted-foreground truncate">
                    {activity.albums?.artist_name}
                  </p>
                  <p className="text-sm md:text-base font-medium truncate">
                    {activity.albums?.album_title}
                  </p>
                  <p className="text-xs md:text-sm text-muted-foreground truncate">
                    {activity.profiles.username}
                  </p>
                  <p className="text-xs md:text-sm text-muted-foreground flex items-center justify-center gap-1.5">
                    {getActivityDisplay(activity).icon}
                    {getActivityDisplay(activity).label}
                  </p>
                </div>
              </div>
            );

            if (!isListActivity && activity.albums) {
              return (
                <AlbumCardActions 
                  key={activity.id}
                  albumId={activity.albums.id} 
                  onActionComplete={loadFeed}
                >
                  <ContextMenuTrigger asChild>
                    {cardContent}
                  </ContextMenuTrigger>
                </AlbumCardActions>
              );
            }

            return <div key={activity.id}>{cardContent}</div>;
          })}
        </div>
      )}
    </div>
  );
};

export default Feed;
