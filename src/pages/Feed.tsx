import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Headphones, Heart, ListPlus, Disc, Check, Star, CalendarArrowDown, CalendarArrowUp, ArrowDownAZ, ArrowUpAZ } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import ListDropdown from "@/components/ListDropdown";
import PeopleGrid from "@/components/PeopleGrid";

interface NewUser {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface RatedAlbum {
  id: string;
  album_title: string;
  artist_name: string;
  artwork_url: string | null;
  slug: string;
  year?: number | null;
  rater_username: string;
  rater_id: string;
  rating: number;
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
}

const Feed = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [albumStatuses, setAlbumStatuses] = useState<Map<string, { isFavorite: boolean; isCurrent: boolean }>>(new Map());
  const [hoveredAlbumId, setHoveredAlbumId] = useState<string | null>(null);
  const [openListMenuActivityId, setOpenListMenuActivityId] = useState<string | null>(null);
  const [newUsers, setNewUsers] = useState<NewUser[]>([]);
  const [ratedAlbums, setRatedAlbums] = useState<RatedAlbum[]>([]);
  const [hasFollows, setHasFollows] = useState(false);
  const navigate = useNavigate();
  const showLoader = useStableLoading(loading);
  const isMobile = useIsMobile();

  const currentTab = searchParams.get("tab") || "";
  const sortParam = searchParams.get("sort") || "";

  useDocumentTitle("Feed");

  const loadFeed = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      // Fetch user profile for greeting
      const { data: profileData } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .single();
      
      if (profileData) {
        setUsername(profileData.username);
      }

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

          deduplicatedActivities.forEach(activity => {
            if (activity.lists?.id) {
              activity.listAlbumCount = countsMap.get(activity.lists.id) || 0;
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

        // Fetch quick ratings from followed users
        const { data: ratingsData } = await supabase
          .from("quick_ratings")
          .select("rating, albums(*), profiles:user_id(id, username)")
          .in("user_id", followingIds)
          .order("updated_at", { ascending: false })
          .limit(100);

        if (ratingsData) {
          const formattedRatings: RatedAlbum[] = ratingsData
            .filter((r: any) => r.albums)
            .map((r: any) => ({
              ...r.albums,
              rater_username: r.profiles?.username || "Unknown",
              rater_id: r.profiles?.id || "",
              rating: r.rating,
            }));
          setRatedAlbums(formattedRatings);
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
      setAlbumStatuses(prev => {
        const newMap = new Map(prev);
        newMap.set(albumId, { ...status, isCurrent });
        return newMap;
      });
      toast.error("Failed to update current");
    }
  };

  // Filter activities by type (must be before early returns to avoid hook order issues)
  const currentActivities = activities.filter(a => a.type === "current" && a.albums);
  const favoriteActivities = activities.filter(a => a.type === "favorite" && a.albums);
  const listActivities = activities.filter(a => (a.type === "list_add" || a.type === "list_create") && a.lists);

  // Sorted activities (by date) - hooks must be called before any return
  const sortedCurrentActivities = useMemo(() => {
    return [...currentActivities].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortParam === "oldest" ? dateA - dateB : dateB - dateA;
    });
  }, [currentActivities, sortParam]);

  const sortedFavoriteActivities = useMemo(() => {
    return [...favoriteActivities].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortParam === "oldest" ? dateA - dateB : dateB - dateA;
    });
  }, [favoriteActivities, sortParam]);

  const sortedListActivities = useMemo(() => {
    return [...listActivities].sort((a, b) => {
      if (sortParam === "za") {
        return (b.lists?.title || "").localeCompare(a.lists?.title || "");
      }
      return (a.lists?.title || "").localeCompare(b.lists?.title || "");
    });
  }, [listActivities, sortParam]);

  const sortedRatedAlbums = useMemo(() => {
    return [...ratedAlbums].sort((a, b) => {
      if (sortParam === "oldest") {
        return a.rating - b.rating;
      }
      return b.rating - a.rating;
    });
  }, [ratedAlbums, sortParam]);

  const sortedNewUsers = useMemo(() => {
    return [...newUsers].sort((a, b) => {
      if (sortParam === "za") {
        return b.username.localeCompare(a.username);
      }
      return a.username.localeCompare(b.username);
    });
  }, [newUsers, sortParam]);

  // Sort helpers
  const updateSort = (newSort: string) => {
    const params: Record<string, string> = {};
    if (currentTab) params.tab = currentTab;
    if (newSort) params.sort = newSort;
    setSearchParams(params);
  };

  const updateTab = (newTab: string) => {
    const params: Record<string, string> = { tab: newTab };
    // Reset sort when changing tabs
    setSearchParams(params);
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  const renderAlbumTile = (activity: Activity) => {
    const albumId = activity.albums?.id;
    const status = albumId ? albumStatuses.get(albumId) : null;
    const isHovered = hoveredAlbumId === activity.id;
    const showQuickActions = isHovered || openListMenuActivityId === activity.id;

    const handleActivityClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (activity.albums) {
        navigate(`/album/${activity.albums.slug}`);
      }
    };

    return (
      <a
        key={activity.id}
        href={activity.albums ? `/album/${activity.albums.slug}` : "#"}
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
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {activity.profiles.username}
          </p>
        </div>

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
  };

  const renderListTile = (activity: Activity) => {
    const handleActivityClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      if (activity.lists) {
        navigate(`/list/${activity.lists.id}`);
      }
    };

    return (
      <a
        key={activity.id}
        href={activity.lists ? `/list/${activity.lists.id}` : "#"}
        onClick={handleActivityClick}
        className="block cursor-pointer hover:bg-hover-overlay transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
      >
        <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
          {activity.albums?.artwork_url ? (
            <img
              src={activity.albums.artwork_url}
              alt={activity.lists?.title || "List"}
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
          <p className="text-sm md:text-base font-medium truncate">{activity.lists?.title}</p>
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {activity.profiles.username}
          </p>
        </div>
      </a>
    );
  };

  const renderRatedAlbumTile = (album: RatedAlbum, index: number) => {
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      navigate(`/album/${album.slug}`);
    };

    return (
      <a
        key={`${album.id}-${album.rater_id}-${index}`}
        href={`/album/${album.slug}`}
        onClick={handleClick}
        className="block cursor-pointer hover:bg-hover-overlay transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
      >
        <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
          {album.artwork_url ? (
            <img
              src={album.artwork_url}
              alt={album.album_title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-muted" />
          )}
        </div>
        <div className="space-y-1 text-center">
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {album.artist_name}
          </p>
          <p className="text-sm md:text-base font-medium truncate">
            {album.album_title}
          </p>
          <p className="text-xs md:text-sm text-muted-foreground truncate">
            {album.rater_username}
          </p>
          <div className="flex items-center justify-center gap-0.5">
            {[1, 2, 3, 4, 5].map((value) => {
              const isFull = value <= album.rating;
              const isHalf = !isFull && value - 0.5 <= album.rating;
              return (
                <div key={value} className="relative w-3 h-3 md:w-4 md:h-4">
                  <Star className="w-3 h-3 md:w-4 md:h-4 fill-muted-foreground/40 absolute" strokeWidth={0} />
                  {isFull && (
                    <Star className="w-3 h-3 md:w-4 md:h-4 fill-foreground absolute" strokeWidth={0} />
                  )}
                  {isHalf && (
                    <div className="absolute overflow-hidden w-[50%] h-full">
                      <Star className="w-3 h-3 md:w-4 md:h-4 fill-foreground" strokeWidth={0} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </a>
    );
  };

  const renderEmptyState = (message: string) => (
    <div className="py-8 text-center text-muted-foreground">
      {message}
    </div>
  );

  // Default to "people" tab for new users, "currents" for those with follows
  const defaultTab = hasFollows ? "currents" : "people";
  const activeTab = currentTab || defaultTab;

  const renderSortButton = () => {
    // Currents, Favorites, Ratings use date sorting (newest/oldest)
    if (activeTab === "currents" || activeTab === "favorites" || activeTab === "ratings") {
      const isNewest = sortParam !== "oldest";
      const label = activeTab === "ratings" 
        ? (isNewest ? "Lowest first" : "Highest first")
        : (isNewest ? "Oldest first" : "Newest first");
      return (
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={() => updateSort(isNewest ? "oldest" : "")}
                className="h-8 w-8 rounded-lg"
              >
                {isNewest ? (
                  <CalendarArrowDown className="w-4 h-4" />
                ) : (
                  <CalendarArrowUp className="w-4 h-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{label}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    // Lists, People use A-Z sorting
    const isAZ = sortParam !== "za";
    return (
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              onClick={() => updateSort(isAZ ? "za" : "")}
              className="h-8 w-8 rounded-lg"
            >
              {isAZ ? (
                <ArrowDownAZ className="w-4 h-4" />
              ) : (
                <ArrowUpAZ className="w-4 h-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isAZ ? "Z to A" : "A to Z"}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <div className="p-8">
      <Tabs value={activeTab} onValueChange={updateTab} className="w-full">
        <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
          <h1 className="text-2xl font-bold text-center md:text-left md:w-1/3">
            Hey {username || "there"}!
          </h1>
          <div className="flex justify-center md:flex-1">
            <TabsList>
              <TabsTrigger value="currents">Currents</TabsTrigger>
              <TabsTrigger value="favorites">Favorites</TabsTrigger>
              <TabsTrigger value="lists">Lists</TabsTrigger>
              <TabsTrigger value="ratings">Ratings</TabsTrigger>
              <TabsTrigger value="people">People</TabsTrigger>
            </TabsList>
          </div>
          <div className="hidden md:flex md:w-1/3 md:justify-end">
            {renderSortButton()}
          </div>
        </div>

        <TabsContent value="currents">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their currents")
          ) : sortedCurrentActivities.length === 0 ? (
            renderEmptyState("No current albums from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {sortedCurrentActivities.map(renderAlbumTile)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="favorites">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their favorites")
          ) : sortedFavoriteActivities.length === 0 ? (
            renderEmptyState("No favorite albums from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {sortedFavoriteActivities.map(renderAlbumTile)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="lists">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their lists")
          ) : sortedListActivities.length === 0 ? (
            renderEmptyState("No lists from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {sortedListActivities.map(renderListTile)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="ratings">
          {!hasFollows ? (
            renderEmptyState("Follow people to see their ratings")
          ) : sortedRatedAlbums.length === 0 ? (
            renderEmptyState("No ratings from people you follow.")
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {sortedRatedAlbums.map(renderRatedAlbumTile)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="people">
          <PeopleGrid 
            people={sortedNewUsers} 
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
