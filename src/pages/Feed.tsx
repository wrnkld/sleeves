import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AlbumGrid from "@/components/AlbumGrid";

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
  } | null;
  lists?: {
    id: string;
    title: string;
  } | null;
}

interface FeaturedRelease {
  id: string;
  album_id: string;
  position: number;
  week_date: string;
  albums: {
    id: string;
    apple_music_id: string;
    album_title: string;
    artist_name: string;
    artwork_url: string | null;
    year: number | null;
    slug: string;
  };
}

const getActivityLabel = (activity: Activity): string => {
  switch (activity.type) {
    case "current":
      return "Current";
    case "favorite":
      return "Favorite";
    case "review":
      return "★★★★★";
    case "list_add":
    case "list_create":
      return activity.lists?.title || "List";
    default:
      return activity.type;
  }
};

const Feed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [featuredReleases, setFeaturedReleases] = useState<FeaturedRelease[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "activity";

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  useEffect(() => {
    loadFeed();
    loadFeaturedReleases();
  }, []);

  const loadFeed = async () => {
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
          albums(id, album_title, artist_name, artwork_url),
          lists(id, title)
        `)
        .in("user_id", followingIds)
        .order("created_at", { ascending: false })
        .limit(50);

      if (activitiesData) {
        setActivities(activitiesData as Activity[]);
      }
    } catch (error) {
      console.error("Error loading feed:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadFeaturedReleases = async () => {
    try {
      const { data, error } = await supabase
        .from("featured_releases")
        .select(`
          *,
          albums(id, apple_music_id, album_title, artist_name, artwork_url, year, slug)
        `)
        .order("week_date", { ascending: false })
        .order("position", { ascending: true });

      if (error) throw error;
      console.log("Featured releases raw data:", data);
      if (data) {
        // Dedupe by album_id (keep first occurrence - most recent week)
        const seen = new Set<string>();
        const deduped = data.filter(fr => {
          if (!fr.albums) return false; // Skip if no album data
          if (seen.has(fr.album_id)) return false;
          seen.add(fr.album_id);
          return true;
        });
        console.log("Featured releases deduped:", deduped);
        setFeaturedReleases(deduped as FeaturedRelease[]);
      }
    } catch (error) {
      console.error("Error loading featured releases:", error);
    } finally {
      setFeaturedLoading(false);
    }
  };


  const renderActivity = (activity: Activity) => {
    const username = activity.profiles.username;

    switch (activity.type) {
      case "favorite":
        return (
          <p>
            <Link to={`/u/${username}`} className="font-semibold hover:underline">
              @{username}
            </Link>{" "}
            favorited{" "}
            {activity.albums && (
              <Link 
                to={`/album/${activity.albums.id}`} 
                className="hover:underline"
              >
                {activity.albums.album_title}
              </Link>
            )}
          </p>
        );
      
      case "current":
        return (
          <p>
            <Link to={`/u/${username}`} className="font-semibold hover:underline">
              @{username}
            </Link>{" "}
            is currently listening to{" "}
            {activity.albums && (
              <Link 
                to={`/album/${activity.albums.id}`} 
                className="hover:underline"
              >
                {activity.albums.album_title}
              </Link>
            )}
          </p>
        );
      
      case "review":
        return (
          <p>
            <Link to={`/u/${username}`} className="font-semibold hover:underline">
              @{username}
            </Link>{" "}
            reviewed{" "}
            {activity.albums && (
              <Link 
                to={`/album/${activity.albums.id}`} 
                className="hover:underline"
              >
                {activity.albums.album_title}
              </Link>
            )}
          </p>
        );
      
      case "list_create":
        return (
          <p>
            <Link to={`/u/${username}`} className="font-semibold hover:underline">
              @{username}
            </Link>{" "}
            created a list{" "}
            {activity.lists && (
              <Link 
                to={`/list/${activity.lists.id}`} 
                className="hover:underline"
              >
                {activity.lists.title}
              </Link>
            )}
          </p>
        );
      
      case "list_add":
        return (
          <p>
            <Link to={`/u/${username}`} className="font-semibold hover:underline">
              @{username}
            </Link>{" "}
            added{" "}
            {activity.albums && (
              <Link 
                to={`/album/${activity.albums.id}`} 
                className="hover:underline"
              >
                {activity.albums.album_title}
              </Link>
            )}
            {" "}to{" "}
            {activity.lists && (
              <Link 
                to={`/list/${activity.lists.id}`} 
                className="hover:underline"
              >
                {activity.lists.title}
              </Link>
            )}
          </p>
        );
      
      default:
        return null;
    }
  };

  // Convert featured releases to album format for AlbumGrid
  const featuredAlbums = featuredReleases.map(fr => ({
    id: fr.albums.id,
    album_title: fr.albums.album_title,
    artist_name: fr.albums.artist_name,
    artwork_url: fr.albums.artwork_url,
    year: fr.albums.year,
  }));

  if (loading && currentTab === "activity") {
    return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="p-8">
      <Tabs value={currentTab} onValueChange={handleTabChange}>
        <TabsList className="mb-6 mx-auto flex w-fit">
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="new">New Releases</TabsTrigger>
        </TabsList>

        <TabsContent value="new">
          {featuredLoading ? (
            <p className="text-muted-foreground text-center py-8">Loading...</p>
          ) : featuredReleases.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No new releases this week</p>
          ) : (
            <AlbumGrid
              albums={featuredAlbums}
              onAlbumClick={(albumId) => {
                const featured = featuredReleases.find(fr => fr.albums.id === albumId);
                if (featured) {
                  navigate(`/album/${featured.albums.slug}`);
                }
              }}
            />
          )}
        </TabsContent>

        <TabsContent value="activity">
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : activities.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              Follow people to see activity
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {activities.filter(a => a.albums || a.lists).map((activity) => {
                const handleActivityClick = () => {
                  const username = activity.profiles.username;
                  
                  if (activity.type === "list_add" || activity.type === "list_create") {
                    if (activity.lists) {
                      navigate(`/list/${activity.lists.id}`);
                    }
                  } else if (activity.type === "favorite" && activity.albums) {
                    navigate(`/album/${activity.albums.id}`);
                  } else if (activity.type === "current" && activity.albums) {
                    navigate(`/album/${activity.albums.id}`);
                  } else if (activity.type === "review" && activity.albums) {
                    navigate(`/album/${activity.albums.id}?tab=reviews`);
                  } else if (activity.albums) {
                    navigate(`/album/${activity.albums.id}`);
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
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {getActivityLabel(activity)}
                    </p>
                  </div>
                </div>
              );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Feed;
