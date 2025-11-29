import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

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
  } | null;
  lists?: {
    id: string;
    title: string;
  } | null;
}

const Feed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFeed();
  }, []);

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
          albums(id, album_title, artist_name),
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
      <div className="p-8">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Feed</h1>
      
      {activities.length === 0 ? (
        <p className="text-muted-foreground">
          No activity yet. Follow people to see what they're listening to.
        </p>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="border-b pb-4">
              {renderActivity(activity)}
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(activity.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;
