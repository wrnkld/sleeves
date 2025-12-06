import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, X } from "lucide-react";
import { searchAlbums, AlbumSearchResult } from "@/lib/apple-music";
import { toast } from "sonner";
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
  
  // Admin curation state
  const [showCurator, setShowCurator] = useState(false);
  const [curatorSearch, setCuratorSearch] = useState("");
  const [curatorResults, setCuratorResults] = useState<AlbumSearchResult[]>([]);
  const [curatorLoading, setCuratorLoading] = useState(false);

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
      // Get the current week's Monday
      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      const weekDate = monday.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from("featured_releases")
        .select(`
          *,
          albums(id, apple_music_id, album_title, artist_name, artwork_url, year, slug)
        `)
        .eq("week_date", weekDate)
        .order("position", { ascending: true });

      if (error) throw error;
      if (data) {
        setFeaturedReleases(data as FeaturedRelease[]);
      }
    } catch (error) {
      console.error("Error loading featured releases:", error);
    } finally {
      setFeaturedLoading(false);
    }
  };

  const handleCuratorSearch = async () => {
    if (!curatorSearch.trim()) return;
    
    setCuratorLoading(true);
    try {
      const results = await searchAlbums(curatorSearch);
      setCuratorResults(results);
    } catch (error) {
      console.error("Error searching:", error);
      toast.error("Search failed");
    } finally {
      setCuratorLoading(false);
    }
  };

  const handleAddToFeatured = async (album: AlbumSearchResult) => {
    try {
      // 1. Check if album already exists in albums table
      const { data: existingAlbum } = await supabase
        .from("albums")
        .select("id")
        .eq("apple_music_id", album.appleId)
        .maybeSingle();

      let albumId: string;

      if (existingAlbum) {
        albumId = existingAlbum.id;
      } else {
        // 2. Generate slug and insert new album
        const { data: slugData } = await supabase.rpc("generate_album_slug", {
          artist_name: album.artistName,
          album_title: album.albumTitle,
        });

        const { data: newAlbum, error: insertError } = await supabase
          .from("albums")
          .insert({
            apple_music_id: album.appleId,
            artist_name: album.artistName,
            album_title: album.albumTitle,
            year: album.year || null,
            artwork_url: album.artworkUrl,
            slug: slugData || `${album.artistName}-${album.albumTitle}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          })
          .select("id")
          .single();

        if (insertError) throw insertError;
        albumId = newAlbum.id;
      }

      // 3. Get current week date (Monday)
      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      const weekDate = monday.toISOString().split('T')[0];

      // 4. Check if already featured this week
      const { data: existingFeatured } = await supabase
        .from("featured_releases")
        .select("id")
        .eq("album_id", albumId)
        .eq("week_date", weekDate)
        .maybeSingle();

      if (existingFeatured) {
        toast.error("Already featured this week");
        return;
      }

      // 5. Get next position
      const { data: positionData } = await supabase
        .from("featured_releases")
        .select("position")
        .eq("week_date", weekDate)
        .order("position", { ascending: false })
        .limit(1);

      const nextPosition = positionData && positionData.length > 0 ? positionData[0].position + 1 : 0;

      // 6. Insert featured release
      const { error: featuredError } = await supabase
        .from("featured_releases")
        .insert({
          album_id: albumId,
          week_date: weekDate,
          position: nextPosition,
        });

      if (featuredError) throw featuredError;

      toast.success("Added to new releases");
      loadFeaturedReleases();
      setCuratorResults([]);
      setCuratorSearch("");
    } catch (error) {
      console.error("Error adding featured release:", error);
      toast.error("Failed to add");
    }
  };

  const handleRemoveFeatured = async (featuredId: string) => {
    try {
      const { error } = await supabase
        .from("featured_releases")
        .delete()
        .eq("id", featuredId);

      if (error) throw error;
      toast.success("Removed from new releases");
      loadFeaturedReleases();
    } catch (error) {
      console.error("Error removing featured release:", error);
      toast.error("Failed to remove");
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
    artwork_url: fr.albums.artwork_url || "",
    year: fr.albums.year || undefined,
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
          {/* Curator toggle */}
          <div className="flex justify-center mb-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCurator(!showCurator)}
            >
              {showCurator ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
              {showCurator ? "Close curator" : "Curate releases"}
            </Button>
          </div>

          {/* Curator search interface */}
          {showCurator && (
            <div className="max-w-md mx-auto mb-8 space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search albums to add..."
                  value={curatorSearch}
                  onChange={(e) => setCuratorSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCuratorSearch()}
                />
                <Button size="sm" onClick={handleCuratorSearch} disabled={curatorLoading}>
                  <Search className="w-4 h-4" />
                </Button>
              </div>
              
              {curatorLoading && (
                <p className="text-center text-muted-foreground text-sm">Searching...</p>
              )}
              
              {curatorResults.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto border border-border rounded-md p-2">
              {curatorResults.map((album) => (
                    <div
                      key={album.appleId}
                      className="flex items-center gap-3 p-2 hover:bg-accent rounded-md cursor-pointer"
                      onClick={() => handleAddToFeatured(album)}
                    >
                      <img
                        src={album.artworkUrl}
                        alt={album.albumTitle}
                        className="w-10 h-10 object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{album.albumTitle}</p>
                        <p className="text-xs text-muted-foreground truncate">{album.artistName}</p>
                      </div>
                      <Plus className="w-4 h-4 text-muted-foreground" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Display featured releases */}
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
