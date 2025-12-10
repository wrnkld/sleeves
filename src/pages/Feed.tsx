import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { createOrNavigateToAlbum } from "@/lib/album-utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  { appleId: "1836212778", artistName: "Melody's Echo Chamber", albumTitle: "Unclouded", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f0/32/de/f032de08-dbff-3faf-bf7b-6093de321876/887828054169.png/600x600bb.jpg", year: 2025 },
  { appleId: "1852628084", artistName: "redveil", albumTitle: "sankofa", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/c3/a9/ac/c3a9acb5-e202-f657-3bae-ecd04b237546/25SYMIM23734.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1846713536", artistName: "Dove Ellis", albumTitle: "Blizzard", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/df/ff/8b/dfff8bcf-5769-d787-8dc4-01592c08e5ad/198704795954_Cover.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1852955553", artistName: "Voices from The Lake", albumTitle: "II", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/7d/b7/fb/7db7fbd9-4b39-8e10-10be-5a461efc6fe9/6154317490468.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1852065809", artistName: "Karri", albumTitle: "Slider II", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/66/61/e1/6661e10d-c0d5-0670-4b39-ae251faca7d5/054853261996.png/600x600bb.jpg", year: 2025 },
  { appleId: "1852316058", artistName: "DJ Narciso", albumTitle: "Dentro De Mim", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/68/ac/71/68ac715c-6a18-86b4-edf1-9f022ef5b578/5056688853624.png/600x600bb.jpg", year: 2025 },
  { appleId: "1851949502", artistName: "The Deep", albumTitle: "KPOP B!TCH", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/fb/3a/b8fb3a10-337b-4600-bb8a-67eb91d1fa82/5026854223315.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1845322228", artistName: "Khruangbin", albumTitle: "The Universe Smiles Upon You ii", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a9/a0/4e/a9a04ef7-ccea-e8be-f1fc-bf1b61d24403/59334.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1831079699", artistName: "Temporary Blessings", albumTitle: "Sumbisori", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/d4/b2/7a/d4b27a55-dc60-8b6a-fe19-634461895da7/57752.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1843113221", artistName: "Nick Cave & The Bad Seeds", albumTitle: "Live God", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/20/75/9b/20759b86-eb29-07d4-cd5a-90275a666519/5400863190460_cover.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1847699508", artistName: "Scorpions", albumTitle: "Coming Home Live", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/58/de/4b/58de4b1a-61d2-eecb-b7b7-fceec8dd737a/25UMGIM57937.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1846925961", artistName: "Jeremy Allen White", albumTitle: "Springsteen: Deliver Me From Nowhere (Original Motion Picture Soundtrack)", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2b/97/a1/2b97a182-1020-6368-2cec-d76fc24f2a15/196873697048.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1853640447", artistName: "Sam Fender", albumTitle: "People Watching (Deluxe)", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/3c/ac/aa/3cacaa12-a598-83d6-ce13-8d6fc07085fc/25UM1IM60982.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1830624932", artistName: "The Waterboys", albumTitle: "The Waterboys Present: Rips From The Cutting Room Floor", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a8/c1/c3/a8c1c3bc-29e1-52c3-edd5-4cff1b89c2e4/25SYMIM21341.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1850585553", artistName: "The Pharcyde", albumTitle: "Labcabincalifornia (30th Anniversary Edition)", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/1b/f3/c8/1bf3c87e-b64f-d1bb-e7e2-11ab5ab9dc13/25CRGIM50944.rgb.jpg/600x600bb.jpg", year: 1995 },
  { appleId: "1853640447", artistName: "Sting", albumTitle: "The Last Ship (Expanded Edition)", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/02/61/ce/0261ce2a-04ea-177b-3aa1-fb3d0228bba4/25UM1IM73641.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1837860957", artistName: "Olivia Rodrigo & Robert Smith", albumTitle: "Friday I'm In Love / Just Like Heaven (Live From Glastonbury)", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/56/75/bb5675cd-b730-24c0-69b1-ad127187559b/25UM1IM35808.rgb.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1825722197", artistName: "Zac Brown Band", albumTitle: "Love & Fear", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f5/2b/b0/f52bb06f-1fd2-67e8-15dc-1a946629776b/659459663962.jpg/600x600bb.jpg", year: 2025 },
  { appleId: "1858332952", artistName: "JVKE & Forrest Frank", albumTitle: "this is what christmas feels like", artworkUrl: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/22/b2/6e/22b26e20-4ba2-270f-2b80-24ef507b8d5a/199806664629.jpg/600x600bb.jpg", year: 2025 },
];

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
  const [albumSlugs, setAlbumSlugs] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "activity";

  const handleTabChange = (value: string) => {
    setSearchParams({ tab: value });
  };

  useEffect(() => {
    loadFeed();
    loadAlbumSlugs();
  }, []);

  const loadAlbumSlugs = async () => {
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
  };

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
            {newReleases.map((release, index) => {
              const cachedSlug = albumSlugs[release.appleId];
              const className = "block cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none";
              
              const content = (
                <>
                  <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40 overflow-hidden">
                    <img
                      src={release.artworkUrl}
                      alt={release.albumTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-xs md:text-sm text-muted-foreground truncate">
                      {release.artistName}
                    </p>
                    <p className="text-sm md:text-base font-medium truncate">
                      {release.albumTitle}
                    </p>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {release.year}
                    </p>
                  </div>
                </>
              );

              // If album is already in DB, use Link for cmd+click support
              if (cachedSlug) {
                return (
                  <Link
                    key={`${release.appleId}-${index}`}
                    to={`/album/${cachedSlug}`}
                    className={className}
                  >
                    {content}
                  </Link>
                );
              }

              // Otherwise, use onClick to create album first
              return (
                <div
                  key={`${release.appleId}-${index}`}
                  className={className}
                  onClick={() => handleNewReleaseClick(release)}
                >
                  {content}
                </div>
              );
            })}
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
