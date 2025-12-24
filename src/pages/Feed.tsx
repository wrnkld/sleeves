import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AlbumCard from "@/components/AlbumCard";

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

interface NewRelease {
  appleId: string;
  artistName: string;
  albumTitle: string;
  artworkUrl: string;
  year: number;
}

const newReleases: NewRelease[] = [
  { appleId: "1859497204", artistName: "21 Savage", albumTitle: "WHAT HAPPENED TO THE STREETS?", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/04/cf/73/04cf7356-aec2-2569-da3e-0d7ad9a3d40d/196873915708.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1829533864", artistName: "This Is Lorelei", albumTitle: "Holo Boy", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e6/e9/24/e6e9248b-cb5e-235b-0645-da0d36cd1ba5/116623.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1859959566", artistName: "Fred again..", albumTitle: "USB", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/72/3c/ed/723cedcb-a706-38bf-3cae-99b5e5da7e12/5026854314648.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1857807871", artistName: "Nas & DJ Premier", albumTitle: "Light-Years", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e7/a1/3c/e7a13c36-8dd1-bed9-fe95-b49f502e23e3/199806575727.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1854037601", artistName: "Conway the Machine", albumTitle: "You Can't Kill God With Bullets", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a6/a3/97/a6a39733-baeb-12d1-f30f-dc8727d0411b/8721416869105.png/600x600bb.jpg", year: 2025 },
  { appleId: "1844668036", artistName: "Leif", albumTitle: "Collide", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/9a/b8/1f/9ab81f5a-d6c7-8885-cbf3-0d5430fe4083/4062548127737.png/600x600bb.jpg", year: 2025 },
  { appleId: "1857876086", artistName: "Fucked Up", albumTitle: "Year of the Goat", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/0f/07/8a/0f078a41-11c2-5de5-586b-3a1ecc1f7fd6/artwork.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1832593364", artistName: "HEALTH", albumTitle: "CONFLICT DLC", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/00/60/10/00601067-bfad-a548-fab1-cb190624c3ed/25CRGIM51072.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1839771042", artistName: "Juliana Hatfield", albumTitle: "Lightning Might Strike", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e2/f0/08/e2f00858-0dbd-21ca-e6b4-4e1baac5a474/Cover_Art_Juliana_Hatfield_Lightning_Might_Strike.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1848436066", artistName: "Fuzz", albumTitle: "Fuzz's Fourth Dream: Singles, Demos And Rarities", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/50/f0/b2/50f0b276-0301-5d67-52bb-c93501d68e0d/657628456520.jpg/600x600bb.jpg", year: 2025 },
];

/**
 * Gets the display label for an activity type.
 * Used to show what action a user took in the activity feed.
 */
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

/**
 * Feed page component showing activity from followed users.
 * 
 * Features:
 * - Activity feed from users you follow
 * - New releases section
 * - Tabbed interface (Activity / New Releases)
 * 
 * Activity types shown:
 * - Favorite: User favorited an album
 * - Current: User marked album as currently listening
 * - Review: User reviewed an album
 * - List operations: User created or added to a list
 * 
 * Activities are deduplicated (only most recent per list shown).
 * 
 * @returns Feed page component
 */
const Feed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [albumSlugs, setAlbumSlugs] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "new";

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  const loadAlbumSlugs = useCallback(async () => {
    const appleIds = newReleases.map(r => r.appleId);
    const { data } = await supabase
      .from("albums")
      .select("apple_music_id, slug")
      .in("apple_music_id", appleIds);
    
    if (data) {
      const slugMap: Record<string, string> = {};
      data.forEach(album => {
        slugMap[album.apple_music_id] = album.slug;
      });
      setAlbumSlugs(slugMap);
    }
  }, []);

  const handleNewReleaseClick = async (release: NewRelease) => {
    // Check if album exists in our cached slugs
    const cachedSlug = albumSlugs[release.appleId];
    
    if (cachedSlug) {
      // Album already exists, just navigate
      navigate(`/album/${cachedSlug}`);
      return;
    }
    
    // Use shared utility to create or navigate to album
    // The utility will handle checking if it exists and creating it if needed
    await createOrNavigateToAlbum(
      {
        appleId: release.appleId,
        artistName: release.artistName,
        albumTitle: release.albumTitle,
        year: release.year,
        artworkUrl: release.artworkUrl,
      },
      navigate
    );
    
    // Note: Cache will be refreshed on next page load via loadAlbumSlugs()
  };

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
    loadAlbumSlugs();
  }, [loadFeed, loadAlbumSlugs]);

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
                to={`/album/${activity.albums.slug}`} 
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
                to={`/album/${activity.albums.slug}`} 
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
                to={`/album/${activity.albums.slug}`} 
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
                to={`/album/${activity.albums.slug}`} 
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
          <TabsTrigger value="new">New releases</TabsTrigger>
        </TabsList>

        <TabsContent value="new">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
            {newReleases.map((release) => (
              <AlbumCard
                key={release.appleId}
                id={release.appleId}
                title={release.albumTitle}
                artistName={release.artistName}
                year={release.year}
                coverUrl={release.artworkUrl}
                onClick={() => handleNewReleaseClick(release)}
                albumData={{
                  appleId: release.appleId,
                  artistName: release.artistName,
                  albumTitle: release.albumTitle,
                  year: release.year,
                  artworkUrl: release.artworkUrl,
                }}
              />
            ))}
          </div>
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
                    navigate(`/album/${activity.albums.slug}`);
                  } else if (activity.type === "current" && activity.albums) {
                    navigate(`/album/${activity.albums.slug}`);
                  } else if (activity.type === "review" && activity.albums) {
                    navigate(`/album/${activity.albums.slug}?tab=reviews`);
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
