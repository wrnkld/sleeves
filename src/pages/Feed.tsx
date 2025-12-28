import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Headphones, Heart, ListPlus } from "lucide-react";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";

interface Activity {
  id: string;
  type: string;
  created_at: string;
  user_id: string;
  album_id: string | null;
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
}

interface ReviewData {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
}

/**
 * Gets the display label for an activity type.
 * Used to show what action a user took in the activity feed.
 */
const getActivityLabel = (activity: Activity): { label: string; icon: React.ReactNode | null } => {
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
 * Activities are deduplicated (only most recent per list shown).
 */
const Feed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<{
    review: ReviewData;
    album: Activity["albums"];
    user: Activity["profiles"];
  } | null>(null);
  const navigate = useNavigate();

  const loadFeed = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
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
        .select(
          `
          *,
          profiles(id, username, avatar_url),
          albums(id, album_title, artist_name, artwork_url, slug, year),
          lists(id, title)
        `
        )
        .in("user_id", followingIds)
        .order("created_at", { ascending: false })
        .limit(50);

      if (activitiesData) {
        // Deduplicate: keep only the most recent activity per list
        const seenListIds = new Set<string>();
        const deduplicatedActivities = (activitiesData as Activity[]).filter(
          (activity) => {
            if (activity.type === "list_add" || activity.type === "list_create") {
              if (activity.lists?.id) {
                if (seenListIds.has(activity.lists.id)) {
                  return false;
                }
                seenListIds.add(activity.lists.id);
              }
            }
            return true;
          }
        );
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
    return (
      <div className="py-8 text-center text-muted-foreground" role="status" aria-live="polite">
        Loading...
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <section aria-labelledby="feed-title">
        <h1 id="feed-title" className="sr-only">
          Activity feed
        </h1>
        <div className="py-8 text-center text-muted-foreground" role="status" aria-live="polite">
          Search albums above. Follow people to see their activity.
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="feed-title" className="relative">
      <h1 id="feed-title" className="sr-only">
        Activity feed
      </h1>

      <div className="p-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
          {activities
            .filter((a) => a.albums || a.lists)
            .map((activity) => {
              const handleActivityClick = async () => {
                if (activity.type === "list_add" || activity.type === "list_create") {
                  if (activity.lists) {
                    navigate(`/list/${activity.lists.id}`);
                  }
                } else if (activity.type === "review" && activity.albums) {
                  // Fetch the review and open modal
                  const { data: reviewData } = await supabase
                    .from("reviews")
                    .select("id, rating, body, created_at")
                    .eq("user_id", activity.user_id)
                    .eq("album_id", activity.album_id)
                    .maybeSingle();

                  if (reviewData) {
                    setSelectedReview({
                      review: reviewData,
                      album: activity.albums,
                      user: activity.profiles,
                    });
                  }
                } else if (activity.albums) {
                  navigate(`/album/${activity.albums.slug}`);
                }
              };

              return (
                <div
                  key={activity.id}
                  className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
                  onClick={handleActivityClick}
                >
                  <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
                    {activity.albums?.artwork_url ? (
                      <img
                        src={activity.albums.artwork_url}
                        alt={activity.albums.album_title}
                        className="w-full h-full object-cover"
                        loading="lazy"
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
                    <p className="text-xs md:text-sm text-muted-foreground flex items-center justify-center gap-2">
                      {getActivityLabel(activity).icon}
                      {getActivityLabel(activity).label}
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

        <div className="p-8">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
            {activities
              .filter((a) => a.albums || a.lists)
              .map((activity) => {
                const handleActivityClick = async () => {
                  if (activity.type === "list_add" || activity.type === "list_create") {
                    if (activity.lists) {
                      navigate(`/list/${activity.lists.id}`);
                    }
                  } else if (activity.type === "review" && activity.albums) {
                    // Fetch the review and open modal
                    const { data: reviewData } = await supabase
                      .from("reviews")
                      .select("id, rating, body, created_at")
                      .eq("user_id", activity.user_id)
                      .eq("album_id", activity.album_id)
                      .maybeSingle();

                    if (reviewData) {
                      setSelectedReview({
                        review: reviewData,
                        album: activity.albums,
                        user: activity.profiles,
                      });
                    }
                  } else if (activity.albums) {
                    navigate(`/album/${activity.albums.slug}`);
                  }
                };

                return (
                  <div
                    key={activity.id}
                    className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
                    onClick={handleActivityClick}
                  >
                    <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
                      {activity.albums?.artwork_url ? (
                        <img
                          src={activity.albums.artwork_url}
                          alt={activity.albums.album_title}
                          className="w-full h-full object-cover"
                          loading="lazy"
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
                      <p className="text-xs md:text-sm text-muted-foreground flex items-center justify-center gap-2">
                        {getActivityLabel(activity).icon}
                        {getActivityLabel(activity).label}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      {selectedReview && selectedReview.album && (
        <ReviewDetailSheet
          open={!!selectedReview}
          onOpenChange={(open) => !open && setSelectedReview(null)}
          review={selectedReview.review}
          album={{
            album_title: selectedReview.album.album_title,
            artist_name: selectedReview.album.artist_name,
            artwork_url: selectedReview.album.artwork_url,
            year: selectedReview.album.year ?? undefined,
          }}
          user={{
            id: selectedReview.user.id,
            username: selectedReview.user.username,
            avatar_url: selectedReview.user.avatar_url,
          }}
        />
      )}
    </section>
  );
};

export default Feed;
