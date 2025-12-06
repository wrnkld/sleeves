import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { searchAlbums, AlbumSearchResult } from "@/lib/apple-music";
import { Search, Plus, X } from "lucide-react";
import { toast } from "sonner";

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

interface FeaturedAlbum {
  id: string;
  album_id: string;
  week_of: string;
  albums: {
    id: string;
    slug: string;
    album_title: string;
    artist_name: string;
    artwork_url: string | null;
    year: number | null;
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
  const [featuredAlbums, setFeaturedAlbums] = useState<FeaturedAlbum[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "activity";

  // Curator state
  const [showCurator, setShowCurator] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<AlbumSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  useEffect(() => {
    loadFeed();
  }, []);

  useEffect(() => {
    if (currentTab === "new") {
      loadFeaturedReleases();
    }
  }, [currentTab]);

  const loadFeaturedReleases = async () => {
    setFeaturedLoading(true);
    try {
      const { data, error } = await supabase
        .from("featured_releases")
        .select(`
          id,
          album_id,
          week_of,
          albums(id, slug, album_title, artist_name, artwork_url, year)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFeaturedAlbums((data || []) as FeaturedAlbum[]);
    } catch (error) {
      console.error("Error loading featured releases:", error);
    } finally {
      setFeaturedLoading(false);
    }
  };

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

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const results = await searchAlbums(searchTerm);
      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
      toast.error("Search failed");
    } finally {
      setSearching(false);
    }
  };

  const handleAddAlbum = async (album: AlbumSearchResult) => {
    setAdding(album.appleId);
    try {
      // First, check if album exists in our database
      const { data: existingAlbum } = await supabase
        .from("albums")
        .select("id")
        .eq("apple_music_id", album.appleId)
        .maybeSingle();

      let albumId: string;

      if (existingAlbum) {
        albumId = existingAlbum.id;
      } else {
        // Generate slug and insert album
        const { data: slugData } = await supabase.rpc("generate_album_slug", {
          artist_name: album.artistName,
          album_title: album.albumTitle,
        });

        const { data: newAlbum, error: insertError } = await supabase
          .from("albums")
          .insert({
            apple_music_id: album.appleId,
            album_title: album.albumTitle,
            artist_name: album.artistName,
            artwork_url: album.artworkUrl,
            year: album.year || null,
            slug: slugData || `${album.artistName}-${album.albumTitle}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          })
          .select("id")
          .single();

        if (insertError) throw insertError;
        albumId = newAlbum.id;
      }

      // Check if already in featured_releases for this week
      const today = new Date().toISOString().split("T")[0];
      const { data: existingFeatured } = await supabase
        .from("featured_releases")
        .select("id")
        .eq("album_id", albumId)
        .eq("week_of", today)
        .maybeSingle();

      if (existingFeatured) {
        toast.error("Already in this week's releases");
        return;
      }

      // Add to featured_releases
      const { error: featuredError } = await supabase
        .from("featured_releases")
        .insert({
          album_id: albumId,
          week_of: today,
        });

      if (featuredError) throw featuredError;

      toast.success("Added to new releases");
      loadFeaturedReleases();
      setSearchResults([]);
      setSearchTerm("");
    } catch (error) {
      console.error("Error adding album:", error);
      toast.error("Failed to add album");
    } finally {
      setAdding(null);
    }
  };

  const handleRemoveAlbum = async (featuredId: string) => {
    try {
      const { error } = await supabase
        .from("featured_releases")
        .delete()
        .eq("id", featuredId);

      if (error) throw error;
      toast.success("Removed from new releases");
      loadFeaturedReleases();
    } catch (error) {
      console.error("Error removing album:", error);
      toast.error("Failed to remove album");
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
              {showCurator ? "Done curating" : "Curate releases"}
            </Button>
          </div>

          {/* Curator UI */}
          {showCurator && (
            <div className="max-w-xl mx-auto mb-8 space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search for albums to add..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
                <Button onClick={handleSearch} disabled={searching}>
                  <Search className="w-4 h-4" />
                </Button>
              </div>

              {/* Search results */}
              {searchResults.length > 0 && (
                <div className="border border-border rounded-md max-h-80 overflow-y-auto">
                  {searchResults.map((album) => (
                    <div
                      key={album.appleId}
                      className="flex items-center gap-3 p-2 hover:bg-accent cursor-pointer"
                      onClick={() => handleAddAlbum(album)}
                    >
                      <img
                        src={album.artworkUrl || "/placeholder.svg"}
                        alt={album.albumTitle}
                        className="w-10 h-10 object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{album.albumTitle}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {album.artistName}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={adding === album.appleId}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Featured releases grid */}
          {featuredLoading ? (
            <div className="py-8 text-center text-muted-foreground">Loading...</div>
          ) : featuredAlbums.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No new releases yet</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {featuredAlbums.map((featured) => (
                <div
                  key={featured.id}
                  className="relative group cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
                  onClick={() => navigate(`/album/${featured.albums.slug}`)}
                >
                  {showCurator && (
                    <button
                      className="absolute top-2 right-2 z-10 p-1 bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveAlbum(featured.id);
                      }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
                    {featured.albums.artwork_url ? (
                      <img
                        src={featured.albums.artwork_url}
                        alt={featured.albums.album_title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-muted" />
                    )}
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-xs md:text-sm text-muted-foreground truncate">
                      {featured.albums.artist_name}
                    </p>
                    <p className="text-sm md:text-base font-medium truncate">
                      {featured.albums.album_title}
                    </p>
                    {featured.albums.year && (
                      <p className="text-xs md:text-sm text-muted-foreground">
                        {featured.albums.year}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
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
