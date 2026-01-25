import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import AlbumCard from "@/components/AlbumCard";
import ListCard from "@/components/ListCard";
import { fetchListDetails } from "@/lib/list-utils";
import { useAlbumModal } from "@/contexts/AlbumModalContext";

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
    apple_music_id: string;
  } | null;
  lists?: {
    id: string;
    title: string;
  } | null;
  listAlbumCount?: number;
  listArtworkUrl?: string | null;
  listArtworkStack?: string[];
}

const Feed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasFollows, setHasFollows] = useState(false);
  const navigate = useNavigate();
  const { openAlbum } = useAlbumModal();
  const showLoader = useStableLoading(loading);

  useDocumentTitle("Feed");

  const loadFeed = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: followsData } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", user.id);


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
          albums(id, album_title, artist_name, artwork_url, slug, year, apple_music_id),
          lists(id, title)
        `)
        .in("user_id", followingIds)
        .order("created_at", { ascending: false })
        .limit(100);

      if (activitiesData) {
        // Deduplicate (feed is ordered newest → oldest):
        // - Keep only the most recent list activity per list
        // - Keep only the most recent current/favorite activity per (user, album, type)
        const seenListIds = new Set<string>();
        const seenAlbumActivityKeys = new Set<string>();

        const deduplicatedActivities = (activitiesData as Activity[]).filter((activity) => {
          // Lists: one tile per list
          if ((activity.type === "list_add" || activity.type === "list_create") && activity.lists?.id) {
            if (seenListIds.has(activity.lists.id)) return false;
            seenListIds.add(activity.lists.id);
            return true;
          }

          // Albums: avoid duplicates when someone toggles on/off/on
          if ((activity.type === "current" || activity.type === "favorite")) {
            const albumId = activity.album_id ?? activity.albums?.id;
            if (albumId) {
              const key = `${activity.type}:${activity.user_id}:${albumId}`;
              if (seenAlbumActivityKeys.has(key)) return false;
              seenAlbumActivityKeys.add(key);
            }
          }

          return true;
        });

        // Fetch album counts and artwork for list activities using batch utility
        const listIds = [...new Set(
          deduplicatedActivities
            .filter((a) => a.lists?.id)
            .map((a) => a.lists!.id)
        )];

        if (listIds.length > 0) {
          const listDetails = await fetchListDetails(listIds);

          deduplicatedActivities.forEach((activity) => {
            if (activity.lists?.id) {
              const details = listDetails.get(activity.lists.id);
              activity.listAlbumCount = details?.album_count || 0;
              activity.listArtworkUrl = details?.artwork_url || null;
              activity.listArtworkStack = details?.artwork_stack || [];
            }
          });
        }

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

  // Filter to only show activities with valid data
  const validActivities = activities.filter(
    (a) => (a.albums && (a.type === "current" || a.type === "favorite")) || 
           (a.lists && (a.type === "list_add" || a.type === "list_create"))
  );

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!hasFollows) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Follow people to see their activity
      </div>
    );
  }

  if (validActivities.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        No activity from people you follow yet.
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
        {validActivities.map((activity) => {
          // Render album cards for current/favorite activities
          if (activity.albums && (activity.type === "current" || activity.type === "favorite")) {
            return (
              <AlbumCard
                key={activity.id}
                id={activity.albums.id}
                title={activity.albums.album_title}
                artistName={activity.albums.artist_name}
                year={activity.albums.year ?? undefined}
                coverUrl={activity.albums.artwork_url || undefined}
                onClick={() => openAlbum({
                  id: activity.albums!.id,
                  album_title: activity.albums!.album_title,
                  artist_name: activity.albums!.artist_name,
                  year: activity.albums!.year ?? undefined,
                  artwork_url: activity.albums!.artwork_url ?? undefined,
                  apple_music_id: activity.albums!.apple_music_id,
                  slug: activity.albums!.slug,
                })}
                footer={<span className="text-xs md:text-sm text-white/80 truncate">{activity.profiles.username}</span>}
              />
            );
          }

          // Render list cards for list activities
          if (activity.lists && (activity.type === "list_add" || activity.type === "list_create")) {
            return (
              <ListCard
                key={activity.id}
                id={activity.lists.id}
                title={activity.lists.title}
                artworkUrl={activity.listArtworkUrl}
                artworkStack={activity.listArtworkStack}
                albumCount={activity.listAlbumCount}
                ownerUsername={activity.profiles.username}
                href={`/list/${activity.lists.id}`}
                onClick={() => navigate(`/list/${activity.lists.id}`)}
              />
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};

export default Feed;
