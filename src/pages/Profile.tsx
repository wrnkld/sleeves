import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import AlbumGrid from "@/components/AlbumGrid";
import FollowButton from "@/components/FollowButton";
import CreateListDialog from "@/components/CreateListDialog";

interface Profile {
  id: string;
  username: string;
  bio?: string;
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
}

interface List {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
}

interface Review {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  albums: {
    id: string;
    album_title: string;
    artist_name: string;
    artwork_url: string | null;
  };
}

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [favorites, setFavorites] = useState<Album[]>([]);
  const [current, setCurrent] = useState<Album[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
    loadCurrentUser();
  }, [username]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);
    }
  };

  const loadProfile = async () => {
    try {
      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load favorites
      const { data: favoritesData, error: favoritesError } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileData.id)
        .eq("type", "favorite");

      if (!favoritesError && favoritesData) {
        setFavorites(favoritesData.map((s: any) => s.albums).filter(Boolean));
      }

      // Load current
      const { data: currentData, error: currentError } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileData.id)
        .eq("type", "current");

      if (!currentError && currentData) {
        setCurrent(currentData.map((s: any) => s.albums).filter(Boolean));
      }

      // Load lists
      const { data: listsData } = await supabase
        .from("lists")
        .select("*")
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      if (listsData) {
        setLists(listsData);
      }

      // Load reviews
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select("*, albums(id, album_title, artist_name, artwork_url)")
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      if (reviewsData) {
        setReviews(reviewsData as Review[]);
      }

      // Check if current user follows this profile
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.id !== profileData.id) {
        const { data: followData } = await supabase
          .from("follows")
          .select("*")
          .eq("follower", user.id)
          .eq("following", profileData.id)
          .maybeSingle();

        setIsFollowing(!!followData);
      }

      // Load follower/following counts
      const { count: followers } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("following", profileData.id);

      const { count: following } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("follower", profileData.id);

      setFollowerCount(followers || 0);
      setFollowingCount(following || 0);
    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <p>Loading...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8">
        <p>Profile not found</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-start gap-4 mb-4">
          <Avatar className="w-20 h-20">
            <AvatarFallback className="text-2xl">
              {profile.username[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-4 mb-2">
              <div>
                <h1 className="text-2xl font-bold">{profile.username}</h1>
                <p className="text-muted-foreground">@{profile.username}</p>
              </div>
              {currentUserId && currentUserId !== profile.id && (
                <FollowButton
                  profileUserId={profile.id}
                  currentUserId={currentUserId}
                  initialIsFollowing={isFollowing}
                  onFollowChange={loadProfile}
                />
              )}
            </div>
            <div className="flex gap-4 text-sm mb-2">
              <span><strong>{followerCount}</strong> followers</span>
              <span><strong>{followingCount}</strong> following</span>
            </div>
            {profile.bio && <p className="mt-2">{profile.bio}</p>}
          </div>
        </div>
      </div>

      <Tabs defaultValue="favorites">
        <TabsList className="w-full justify-center">
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
          <TabsTrigger value="current">Current</TabsTrigger>
          <TabsTrigger value="lists">Lists</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
        </TabsList>
        <TabsContent value="favorites" className="mt-6">
          <AlbumGrid 
            albums={favorites} 
            onAlbumClick={(id) => navigate(`/album/${id}`)}
          />
        </TabsContent>
        <TabsContent value="current" className="mt-6">
          <AlbumGrid 
            albums={current} 
            onAlbumClick={(id) => navigate(`/album/${id}`)}
          />
        </TabsContent>
        <TabsContent value="lists" className="mt-6">
          {currentUserId === profile.id && (
            <div className="mb-4">
              <CreateListDialog userId={profile.id} onListCreated={loadProfile} />
            </div>
          )}
          {lists.length === 0 ? (
            <p className="text-muted-foreground">No lists yet.</p>
          ) : (
            <div className="space-y-4">
              {lists.map((list) => (
                <div
                  key={list.id}
                  onClick={() => navigate(`/list/${list.id}`)}
                  className="border p-4 rounded-lg cursor-pointer hover:bg-muted/50"
                >
                  <h3 className="font-semibold">{list.title}</h3>
                  {list.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {list.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="reviews" className="mt-6">
          {reviews.length === 0 ? (
            <p className="text-muted-foreground">No reviews yet.</p>
          ) : (
            <div className="space-y-6">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="border p-4 rounded-lg cursor-pointer hover:bg-muted/50"
                  onClick={() => navigate(`/album/${review.albums.id}`)}
                >
                  <div className="flex gap-4">
                    <div className="w-16 h-16 bg-muted flex-shrink-0">
                      {review.albums.artwork_url ? (
                        <img
                          src={review.albums.artwork_url}
                          alt={review.albums.album_title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                          No cover
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{review.albums.album_title}</h3>
                      <p className="text-sm text-muted-foreground">{review.albums.artist_name}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-yellow-500">
                          {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {review.rating}/5
                        </span>
                      </div>
                      {review.body && (
                        <p className="text-sm mt-2 line-clamp-2">{review.body}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
