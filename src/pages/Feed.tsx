import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Headphones, Heart, ListPlus, Star, Disc, Check } from "lucide-react";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import ListDropdown from "@/components/ListDropdown";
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
}

interface ReviewData {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
}

/**
 * Renders star rating with half-star support
 */
const StarRating = ({ rating }: { rating: number }) => (
  <div className="flex items-center justify-center gap-0.5">
    {[1, 2, 3, 4, 5].map((value) => {
      const isFull = value <= rating;
      const isHalf = !isFull && value - 0.5 <= rating;
      return (
        <div key={value} className="relative w-4 h-4">
          <Star className="w-4 h-4 fill-muted-foreground/40 absolute" strokeWidth={0} />
          {isFull && (
            <Star className="w-4 h-4 fill-foreground absolute" strokeWidth={0} />
          )}
          {isHalf && (
            <div className="absolute overflow-hidden w-[50%] h-full">
              <Star className="w-4 h-4 fill-foreground" strokeWidth={0} />
            </div>
          )}
        </div>
      );
    })}
  </div>
);

/**
 * Gets the display label for an activity type.
 * Used to show what action a user took in the activity feed.
 */
const getActivityLabel = (activity: Activity): { label: string; icon: React.ReactNode | null; isRating?: boolean } => {
  switch (activity.type) {
    case "current":
      return { label: "Current", icon: <Headphones className="w-4 h-4" /> };
    case "favorite":
      return { label: "Favorite", icon: <Heart className="w-4 h-4" /> };
    case "review":
      return { label: "", icon: null, isRating: true };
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
  const [userId, setUserId] = useState<string | null>(null);
  const [albumStatuses, setAlbumStatuses] = useState<Map<string, { isFavorite: boolean; isCurrent: boolean }>>(new Map());
  const [hoveredAlbumId, setHoveredAlbumId] = useState<string | null>(null);
  const [openListMenuActivityId, setOpenListMenuActivityId] = useState<string | null>(null);
  const navigate = useNavigate();
  const showLoader = useStableLoading(loading);
  const isMobile = useIsMobile();

  // Set document title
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
        setLoading(false);
        return;
      }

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

        // Fetch album counts for list activities
        const listIds = deduplicatedActivities
          .filter(a => a.lists?.id)
          .map(a => a.lists!.id);

        if (listIds.length > 0) {
          const countsMap = new Map<string, number>();
          await Promise.all(
            listIds.map(async (listId) => {
              const { count } = await supabase
                .from("list_items")
                .select("*", { count: "exact", head: true })
                .eq("list_id", listId);
              countsMap.set(listId, count || 0);
            })
          );

          // Add counts to activities
          deduplicatedActivities.forEach(activity => {
            if (activity.lists?.id) {
              activity.listAlbumCount = countsMap.get(activity.lists.id) || 0;
            }
          });
        }

        setActivities(deduplicatedActivities);

        // Fetch current user's statuses for album activities (dedupe IDs first)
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

  const handleToggleFavorite = async (albumId: string) => {
    if (!userId) {
      toast.error("Please sign in to add favorites");
      return;
    }

    const status = albumStatuses.get(albumId) ?? { isFavorite: false, isCurrent: false };
    const isFavorite = status.isFavorite;

    // Optimistic update
    setAlbumStatuses(prev => {
      const newMap = new Map(prev);
      newMap.set(albumId, { ...status, isFavorite: !isFavorite });
      return newMap;
    });

    try {
      if (isFavorite) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "favorite");
        toast.success("Removed from favorites");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: albumId, type: "favorite" });
        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: albumId, type: "favorite" });
        toast.success("Added to favorites");
      }
    } catch (error) {
      // Revert on error
      setAlbumStatuses(prev => {
        const newMap = new Map(prev);
        newMap.set(albumId, { ...status, isFavorite });
        return newMap;
      });
      toast.error("Failed to update favorite");
    }
  };

  const handleToggleCurrent = async (albumId: string) => {
    if (!userId) {
      toast.error("Please sign in to add to current");
      return;
    }

    const status = albumStatuses.get(albumId) ?? { isFavorite: false, isCurrent: false };
    const isCurrent = status.isCurrent;

    // Optimistic update
    setAlbumStatuses(prev => {
      const newMap = new Map(prev);
      newMap.set(albumId, { ...status, isCurrent: !isCurrent });
      return newMap;
    });

    try {
      if (isCurrent) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", "current");
        toast.success("Removed from current");
      } else {
        await supabase
          .from("statuses")
          .insert({ user_id: userId, album_id: albumId, type: "current" });
        await supabase
          .from("activities")
          .insert({ user_id: userId, album_id: albumId, type: "current" });
        toast.success("Added to current");
      }
    } catch (error) {
      // Revert on error
      setAlbumStatuses(prev => {
        const newMap = new Map(prev);
        newMap.set(albumId, { ...status, isCurrent });
        return newMap;
      });
      toast.error("Failed to update current");
    }
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const getHref = (activity: Activity) => {
    if (activity.type === "list_add" || activity.type === "list_create") {
      return activity.lists ? `/list/${activity.lists.id}` : "#";
    }
    return activity.albums ? `/album/${activity.albums.slug}` : "#";
  };

  return (
    <div className="p-8">
      {activities.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          Search albums above. Follow people to see activity.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
          {activities.filter(a => a.albums || a.lists).map((activity) => {
            const handleActivityClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
              // Allow Ctrl+click / Cmd+click to open in new tab naturally
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();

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

            const isListActivity = activity.type === "list_add" || activity.type === "list_create";

            // Render list activities like ListCard
            if (isListActivity && activity.lists) {
              return (
                <a
                  key={activity.id}
                  href={`/list/${activity.lists.id}`}
                  onClick={handleActivityClick}
                  className="block cursor-pointer hover:bg-hover-overlay transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
                >
                  <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
                    {activity.albums?.artwork_url ? (
                      <img
                        src={activity.albums.artwork_url}
                        alt={activity.lists.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Disc size={48} />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {activity.listAlbumCount} {activity.listAlbumCount === 1 ? 'album' : 'albums'}
                    </p>
                    <p className="text-sm md:text-base font-medium truncate">{activity.lists.title}</p>
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="flex-1 text-right text-xs md:text-sm text-muted-foreground truncate">
                        {activity.profiles.username}
                      </span>
                      <span className="flex-shrink-0">
                        <ListPlus className="w-4 h-4" />
                      </span>
                      <span className="flex-1 text-left text-xs md:text-sm text-muted-foreground truncate">
                        List
                      </span>
                    </div>
                  </div>
                </a>
              );
            }

            // Render album activities (favorite, current, review)
            const albumId = activity.albums?.id;
            const status = albumId ? albumStatuses.get(albumId) : null;
            const isHovered = hoveredAlbumId === activity.id;
            const showQuickActions = isHovered || openListMenuActivityId === activity.id;
            return (
              <a
                key={activity.id}
                href={getHref(activity)}
                onClick={handleActivityClick}
                onMouseEnter={() => setHoveredAlbumId(activity.id)}
                onMouseLeave={() => setHoveredAlbumId(null)}
                className="relative block cursor-pointer hover:bg-hover-overlay transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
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
                  {getActivityLabel(activity).isRating && activity.rating ? (
                    <div className="flex items-center justify-center gap-2">
                      <span className="flex-1 text-right text-xs md:text-sm text-muted-foreground truncate">
                        {activity.profiles.username}
                      </span>
                      <StarRating rating={activity.rating} />
                      <span className="flex-1" />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="flex-1 text-right text-xs md:text-sm text-muted-foreground truncate">
                        {activity.profiles.username}
                      </span>
                      <span className="flex-shrink-0">
                        {getActivityLabel(activity).icon}
                      </span>
                      <span className="flex-1 text-left text-xs md:text-sm text-muted-foreground truncate">
                        {getActivityLabel(activity).label}
                      </span>
                    </div>
                  )}
                </div>

                {/* Quick action buttons - desktop only */}
                {showQuickActions && albumId && userId && !isMobile && (
                  <div className="absolute bottom-1 md:bottom-5 left-0 right-0 flex justify-center animate-fade-in-up">
                    <TooltipProvider delayDuration={300}>
                      <div className="flex gap-2 justify-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleToggleFavorite(albumId);
                              }}
                              className={`h-8 rounded-lg transition-colors duration-200 ${
                                status?.isFavorite ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"
                              }`}
                            >
                              <Heart className="w-4 h-4 flex-shrink-0" />
                              {status?.isFavorite && <Check className="w-3 h-3 flex-shrink-0" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{status?.isFavorite ? "Remove from favorites" : "Add to favorites"}</p>
                          </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleToggleCurrent(albumId);
                              }}
                              className={`h-8 rounded-lg transition-colors duration-200 ${
                                status?.isCurrent ? "bg-accent text-primary px-2 gap-1" : "w-8 bg-transparent"
                              }`}
                            >
                              <Headphones className="w-4 h-4 flex-shrink-0" />
                              {status?.isCurrent && <Check className="w-3 h-3 flex-shrink-0" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{status?.isCurrent ? "Remove from current" : "Add to current"}</p>
                          </TooltipContent>
                        </Tooltip>

                        <ListDropdown
                          albumId={albumId}
                          userId={userId}
                          onOpenChange={(open) => {
                            setOpenListMenuActivityId((prev) =>
                              open ? activity.id : prev === activity.id ? null : prev,
                            );
                          }}
                        />
                      </div>
                    </TooltipProvider>
                  </div>
                )}
              </a>
            );
          })}
        </div>
      )}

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
    </div>
  );
};

export default Feed;
