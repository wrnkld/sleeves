import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import AlbumGrid from "@/components/AlbumGrid";
import FollowButton from "@/components/FollowButton";
import CreateListDialog from "@/components/CreateListDialog";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import { Music, Plus } from "lucide-react";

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
  created_at: string;
  artwork_url?: string | null;
  album_count?: number;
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
  const [createListOpen, setCreateListOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);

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

      // Load lists with first album artwork and count
      const { data: listsData } = await supabase
        .from("lists")
        .select("*")
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      if (listsData) {
        // Fetch first album artwork and count for each list
        const listsWithDetails = await Promise.all(
          listsData.map(async (list) => {
            const { data: listItem } = await supabase
              .from("list_items")
              .select("albums(artwork_url)")
              .eq("list_id", list.id)
              .limit(1)
              .maybeSingle();
            
            const { count } = await supabase
              .from("list_items")
              .select("*", { count: "exact", head: true })
              .eq("list_id", list.id);
            
            return {
              ...list,
              artwork_url: listItem?.albums?.artwork_url || null,
              album_count: count || 0,
            };
          })
        );
        setLists(listsWithDetails);
      }

      // Load reviews
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select("*, albums(id, album_title, artist_name, artwork_url, year)")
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
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-4">
            <Avatar className="w-20 h-20">
              <AvatarFallback className="text-2xl">
                {profile.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold mb-2">{profile.username}</h1>
              <div className="flex gap-4 text-sm">
                <span><strong>{followerCount}</strong> followers</span>
                <span><strong>{followingCount}</strong> following</span>
              </div>
              {profile.bio && <p className="mt-2">{profile.bio}</p>}
            </div>
          </div>
          <div>
            {currentUserId === profile.id ? (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setCreateListOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  List
                </Button>
                <Button variant="outline">
                  Edit profile
                </Button>
              </div>
            ) : currentUserId && (
              <FollowButton
                profileUserId={profile.id}
                currentUserId={currentUserId}
                initialIsFollowing={isFollowing}
                onFollowChange={loadProfile}
              />
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="favorites">
        <div className="flex justify-center">
          <TabsList>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="current">Current</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>
        </div>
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
          {lists.length === 0 ? (
            <p className="text-muted-foreground">No lists yet.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 border">
              {lists.map((list) => (
                <div
                  key={list.id}
                  onClick={() => navigate(`/list/${list.id}`)}
                  className="border-r border-b cursor-pointer hover:bg-muted/50 py-16 px-10"
                >
                  <div className="w-40 h-40 bg-muted mx-auto mb-4">
                    {list.artwork_url ? (
                      <img
                        src={list.artwork_url}
                        alt={list.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Music size={48} />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="font-medium truncate">{list.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {list.album_count || 0} {list.album_count === 1 ? 'album' : 'albums'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="reviews" className="mt-6">
          {reviews.length === 0 ? (
            <p className="text-muted-foreground">No reviews yet.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 border">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  onClick={() => {
                    setSelectedReview(review);
                    setReviewDetailOpen(true);
                  }}
                  className="border-r border-b cursor-pointer hover:bg-muted/50 py-16 px-10"
                >
                  <div className="w-40 h-40 bg-muted mx-auto mb-4">
                    {review.albums.artwork_url ? (
                      <img
                        src={review.albums.artwork_url}
                        alt={review.albums.album_title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Music size={48} />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-sm text-muted-foreground truncate">{review.albums.artist_name}</p>
                    <p className="font-medium truncate">{review.albums.album_title}</p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-yellow-500 text-sm">
                        {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create List Dialog */}
      {currentUserId === profile.id && (
        <CreateListDialog 
          userId={profile.id} 
          onListCreated={() => {
            loadProfile();
            setCreateListOpen(false);
          }}
          open={createListOpen}
          onOpenChange={setCreateListOpen}
        />
      )}

      {/* Review Detail Sheet */}
      {selectedReview && (
        <ReviewDetailSheet
          open={reviewDetailOpen}
          onOpenChange={setReviewDetailOpen}
          review={selectedReview}
          album={selectedReview.albums}
          user={{ username: profile.username }}
        />
      )}
    </div>
  );
};

export default Profile;
