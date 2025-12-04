import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getTopCharts, AlbumSearchResult } from "@/lib/apple-music";
import AlbumGrid from "@/components/AlbumGrid";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Disc3 } from "lucide-react";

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
  const [trendingAlbums, setTrendingAlbums] = useState<AlbumSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "activity";

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  useEffect(() => {
    loadFeed();
    loadTrending();
  }, []);

  const loadTrending = async () => {
    try {
      const albums = await getTopCharts();
      setTrendingAlbums(albums);
    } catch (error) {
      console.error("Error loading trending:", error);
    } finally {
      setTrendingLoading(false);
    }
  };

  const handleAlbumClick = async (appleId: string) => {
    const album = trendingAlbums.find(a => a.appleId === appleId);
    if (!album) return;

    try {
      // Check if album exists
      const { data: existingAlbum } = await supabase
        .from("albums")
        .select("id")
        .eq("apple_music_id", appleId)
        .maybeSingle();

      if (existingAlbum) {
        navigate(`/album/${existingAlbum.id}`);
        return;
      }

      // Generate slug
      const { data: slug } = await supabase.rpc("generate_album_slug", {
        artist_name: album.artistName,
        album_title: album.albumTitle,
      });

      // Insert new album
      const { data: newAlbum, error } = await supabase
        .from("albums")
        .insert({
          apple_music_id: appleId,
          artist_name: album.artistName,
          album_title: album.albumTitle,
          year: album.year,
          artwork_url: album.artworkUrl,
          slug: slug,
        })
        .select("id")
        .single();

      if (error) throw error;
      if (newAlbum) {
        navigate(`/album/${newAlbum.id}`);
      }
    } catch (error) {
      console.error("Error navigating to album:", error);
      toast({ title: "Error loading album", variant: "destructive" });
    }
  };

  const loadFeed = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get list of users I follow
      const { data: followsData } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", user.id);

      if (!followsData || followsData.length === 0) {
        setLoading(false);
        return;
      }

      const followingIds = followsData.map((f) => f.following);

      // Get activities from followed users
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

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 text-muted-foreground py-8">
        <Disc3 className="w-4 h-4 animate-spin-slow" />
        Loading...
      </div>
    );
  }

  const albumsForGrid = trendingAlbums.map(album => ({
    id: album.appleId,
    album_title: album.albumTitle,
    artist_name: album.artistName,
    year: album.year,
    artwork_url: album.artworkUrl,
  }));

  return (
    <div className="p-8">
      <Tabs value={currentTab} onValueChange={handleTabChange}>
        <TabsList className="mb-6 mx-auto flex w-fit">
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="new">Trending</TabsTrigger>
        </TabsList>

        <TabsContent value="new">
          {trendingLoading ? (
            <div className="flex items-center justify-center gap-2 text-muted-foreground py-8">
              <Disc3 className="w-4 h-4 animate-spin-slow" />
              Loading...
            </div>
          ) : (
            <AlbumGrid 
              albums={albumsForGrid} 
              onAlbumClick={handleAlbumClick} 
            />
          )}
        </TabsContent>

        <TabsContent value="activity">
          {loading ? (
            <div className="flex items-center justify-center gap-2 text-muted-foreground py-8">
              <Disc3 className="w-4 h-4 animate-spin-slow" />
              Loading...
            </div>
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
                  } else if (activity.type === "favorite") {
                    navigate(`/u/${username}?tab=favorites`);
                  } else if (activity.type === "current") {
                    navigate(`/u/${username}?tab=current`);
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
