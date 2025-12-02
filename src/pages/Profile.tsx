import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AlbumGrid from "@/components/AlbumGrid";
import FollowButton from "@/components/FollowButton";
import CreateListDialog from "@/components/CreateListDialog";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import { Music, ListPlus, UserPen, Trash2, LogOut } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

interface Profile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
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
  const [searchParams, setSearchParams] = useSearchParams();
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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [editedUsername, setEditedUsername] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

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
        .eq("type", "favorite")
        .order("created_at", { ascending: false });

      if (!favoritesError && favoritesData) {
        setFavorites(favoritesData.map((s: any) => s.albums).filter(Boolean));
      }

      // Load current
      const { data: currentData, error: currentError } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileData.id)
        .eq("type", "current")
        .order("created_at", { ascending: false });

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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleDeleteAccount = async () => {
    if (!currentUserId || currentUserId !== profile?.id) return;
    
    setIsDeleting(true);
    try {
      // Call edge function to delete user
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-user`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete account');
      }
      
      toast.success("Account deleted");
      navigate("/auth");
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete account");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  const handleEditProfile = () => {
    if (profile) {
      setEditedUsername(profile.username);
      setAvatarFile(null);
      setEditSheetOpen(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!currentUserId || !profile) return;

    setIsSaving(true);
    try {
      let avatarUrl = profile.avatar_url;

      // Upload avatar if selected
      if (avatarFile) {
        const fileExt = avatarFile.name.split('.').pop();
        const fileName = `${currentUserId}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, avatarFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);
        
        avatarUrl = publicUrl;
      }

      // Update profile
      const { error } = await supabase
        .from('profiles')
        .update({
          username: editedUsername.trim(),
          avatar_url: avatarUrl,
        })
        .eq('id', currentUserId);

      if (error) throw error;

      setProfile({ ...profile, username: editedUsername.trim(), avatar_url: avatarUrl });
      toast.success("Profile updated");
      setEditSheetOpen(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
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
    <div className="p-4 md:p-8">
      <div className="mb-8">
        {/* Mobile: stacked centered layout, Desktop: side-by-side */}
        <div className="flex flex-col items-center text-center md:flex-row md:items-start md:text-left md:justify-between mb-4">
          <div className="flex flex-col items-center md:flex-row md:items-start gap-4">
            <Avatar className="w-24 h-24 md:w-20 md:h-20">
              {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className="text-2xl">
                {profile.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold mb-2">{profile.username}</h1>
              <div className="flex gap-4 text-sm text-muted-foreground justify-center md:justify-start">
                <span><strong className="font-semibold text-foreground">{followerCount}</strong> followers</span>
                <span><strong className="font-semibold text-foreground">{followingCount}</strong> following</span>
              </div>
              {profile.bio && <p className="mt-2">{profile.bio}</p>}
            </div>
          </div>
          
          {/* Action buttons - centered on mobile, right-aligned on desktop */}
          <div className="mt-4 md:mt-0">
            {currentUserId === profile.id ? (
              <TooltipProvider>
                <div className="flex gap-2 justify-center">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setCreateListOpen(true)}
                        className="h-8 w-8 rounded-lg"
                      >
                        <ListPlus className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>New list</p>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleEditProfile}
                        className="h-8 w-8 rounded-lg"
                      >
                        <UserPen className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Edit profile</p>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setDeleteDialogOpen(true)}
                        className="h-8 w-8 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Delete account</p>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleSignOut}
                        className="h-8 w-8 rounded-lg"
                      >
                        <LogOut className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Sign out</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </TooltipProvider>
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

      <Tabs value={searchParams.get("tab") || "favorites"} onValueChange={(value) => setSearchParams({ tab: value })}>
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
            <p className="text-muted-foreground text-center">No lists yet.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {lists.map((list) => (
                <div
                  key={list.id}
                  onClick={() => navigate(`/list/${list.id}`)}
                  className="border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent transition-colors py-4 px-3 md:py-16 md:px-10"
                >
                  <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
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
                    <p className="text-sm md:text-base font-medium truncate">{list.title}</p>
                    <p className="text-xs md:text-sm text-muted-foreground">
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
            <p className="text-muted-foreground text-center">No reviews yet.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  onClick={() => navigate(`/album/${review.albums.id}`)}
                  className="border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent transition-colors py-4 px-3 md:py-16 md:px-10"
                >
                  <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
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
                    <p className="text-xs md:text-sm text-muted-foreground truncate">{review.albums.artist_name}</p>
                    <p className="text-sm md:text-base font-medium truncate">{review.albums.album_title}</p>
                    <div className="flex items-center justify-center gap-1">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <span
                          key={value}
                          className={`text-xs md:text-sm ${value <= review.rating ? "text-foreground" : "text-muted-foreground/40"}`}
                        >
                          ★
                        </span>
                      ))}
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

      {/* Edit Profile Dialog */}
      <Dialog open={editSheetOpen} onOpenChange={setEditSheetOpen}>
        <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          
          <div className="mt-6 space-y-6">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={editedUsername}
                onChange={(e) => setEditedUsername(e.target.value)}
                placeholder="Username"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="avatar">Avatar</Label>
              <Input
                id="avatar"
                type="file"
                accept="image/*"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                className="mt-2"
              />
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSaveProfile}
                disabled={isSaving || !editedUsername.trim()}
              >
                {isSaving ? "Saving..." : "Save"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditSheetOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Account Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your account and remove all of your data including reviews, lists, and favorites.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 sm:justify-start">
            <AlertDialogAction 
              onClick={handleDeleteAccount}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Profile;
