import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, useCallback, useMemo } from "react";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { fetchListDetails } from "@/lib/list-utils";
import { usernameSchema, profileNameSchema, validateInput, isValidationError } from "@/lib/validation";
import { getAvatarColor } from "@/lib/avatar-utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import AlbumGrid from "@/components/AlbumGrid";
import AlbumCard from "@/components/AlbumCard";
import ListCard from "@/components/ListCard";
import ReviewGrid from "@/components/ReviewGrid";
import FollowButton from "@/components/FollowButton";
import CreateListDialog from "@/components/CreateListDialog";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import { FollowersModal } from "@/components/FollowersModal";
import ReviewForm from "@/components/ReviewForm";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useProfileAlbumActions } from "@/hooks/useProfileAlbumActions";
import { ListPlus, UserPen, LogOut, Moon, Check } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

interface Profile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  first_name?: string | null;
  last_name?: string | null;
}

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  slug: string;
}

interface List {
  id: string;
  title: string;
  created_at: string;
  artwork_url?: string | null;
  album_count?: number;
  profiles?: { username: string };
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
    slug: string;
  };
}

/**
 * ProfileAlbumsTab component with quick actions for favorites/current albums
 */
const ProfileAlbumsTab = ({
  albums,
  onAlbumClick,
  emptyMessage,
  tabType,
  onFavoriteRemoved,
  onCurrentRemoved,
}: {
  albums: Album[];
  onAlbumClick: (slug: string) => void;
  emptyMessage: string;
  tabType: "favorites" | "current";
  onFavoriteRemoved?: (albumId: string) => void;
  onCurrentRemoved?: (albumId: string) => void;
}) => {
  const { statuses, toggleFavorite, toggleCurrent, userId } = useProfileAlbumActions(albums);

  const handleToggleFavorite = async (albumId: string): Promise<boolean> => {
    const status = statuses.find(s => s.albumId === albumId);
    const wasOn = status?.isFavorite ?? false;
    const success = await toggleFavorite(albumId);
    if (success && wasOn) {
      // Was favorite, now removed - notify parent
      onFavoriteRemoved?.(albumId);
    }
    return success;
  };

  const handleToggleCurrent = async (albumId: string): Promise<boolean> => {
    const status = statuses.find(s => s.albumId === albumId);
    const wasOn = status?.isCurrent ?? false;
    const success = await toggleCurrent(albumId);
    if (success && wasOn) {
      // Was current, now removed - notify parent
      onCurrentRemoved?.(albumId);
    }
    return success;
  };

  return (
    <AlbumGrid
      albums={albums}
      onAlbumClick={(slug, e) => onAlbumClick(slug)}
      emptyMessage={emptyMessage}
      showQuickActions={!!userId}
      albumStatuses={statuses}
      onToggleFavorite={handleToggleFavorite}
      onToggleCurrent={handleToggleCurrent}
      userId={userId || undefined}
    />
  );
};

/**
 * Profile page component displaying a user's profile information.
 * 
 * Features:
 * - Profile header with avatar, name, username, and stats
 * - Tabs for Favorites, Current, Lists, and Reviews
 * - Edit profile functionality (for own profile)
 * - Follow/unfollow functionality (for other users)
 * - Real-time follower/following counts
 * 
 * The username is displayed with a tooltip showing the real name (first + last)
 * if available. If no real name is set, just the username is shown.
 * 
 * @returns Profile page component
 */
const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme, setTheme } = useTheme();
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
  const [isDeleting, setIsDeleting] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [editedUsername, setEditedUsername] = useState("");
  const [editedFirstName, setEditedFirstName] = useState("");
  const [editedLastName, setEditedLastName] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [followersModalType, setFollowersModalType] = useState<"followers" | "following">("followers");
  const [editReviewOpen, setEditReviewOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [showReviewDeleteConfirm, setShowReviewDeleteConfirm] = useState(false);
  const [showDeleteConfirmInEdit, setShowDeleteConfirmInEdit] = useState(false);
  const [isDeletingReview, setIsDeletingReview] = useState(false);
  const showLoader = useStableLoading(loading);

  // Set document title
  useDocumentTitle(profile ? `@${profile.username}` : null);

  /**
   * Loads the current authenticated user's ID.
   * Used to determine if the profile being viewed belongs to the current user.
   */
  const loadCurrentUser = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);
    }
  }, []);

  /**
   * Loads all profile data including:
   * - Profile information (username, bio, avatar, name)
   * - Favorites and current albums
   * - Lists with artwork and counts
   * - Reviews
   * - Follow status and counts
   * 
   * Uses multiple parallel queries for efficiency.
   */
  const loadProfile = useCallback(async () => {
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
      // The first album's artwork is used as the list cover image
      const { data: listsData } = await supabase
        .from("lists")
        .select("*, profiles(username)")
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      if (listsData) {
        // Batch fetch artwork and counts for all lists (avoids N+1 queries)
        const listIds = listsData.map((list) => list.id);
        const detailsMap = await fetchListDetails(listIds);
        
        const listsWithDetails = listsData.map((list) => {
          const details = detailsMap.get(list.id);
          return {
            ...list,
            artwork_url: details?.artwork_url || null,
            album_count: details?.album_count || 0,
            profiles: list.profiles,
          };
        });
        setLists(listsWithDetails);
      }

      // Load reviews
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select("*, albums(id, album_title, artist_name, artwork_url, year, slug)")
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
  }, [username]);

  // Reset state when navigating to a different profile
  useEffect(() => {
    setFollowerCount(0);
    setFollowingCount(0);
    setProfile(null);
    setLoading(true);
    loadProfile();
    loadCurrentUser();
  }, [username, loadProfile, loadCurrentUser]);

  // Helper to reload just the lists data
  const reloadLists = useCallback(async () => {
    if (!profile?.id) return;
    
    const { data: listsData } = await supabase
      .from("lists")
      .select("*, profiles(username)")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false });

    if (listsData) {
      // Batch fetch artwork and counts (avoids N+1 queries)
      const listIds = listsData.map((list) => list.id);
      const detailsMap = await fetchListDetails(listIds);
      
      const listsWithDetails = listsData.map((list) => {
        const details = detailsMap.get(list.id);
        return {
          ...list,
          artwork_url: details?.artwork_url || null,
          album_count: details?.album_count || 0,
          profiles: list.profiles,
        };
      });
      setLists(listsWithDetails);
    }
  }, [profile?.id]);

  // Lightweight refetch for follow changes (just counts + isFollowing, not full profile)
  const refetchFollowState = useCallback(async () => {
    if (!profile?.id) return;

    const [{ count: followers }, { count: following }] = await Promise.all([
      supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("following", profile.id),
      supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("follower", profile.id),
    ]);

    setFollowerCount(followers || 0);
    setFollowingCount(following || 0);

    // Update isFollowing for current user
    if (currentUserId && currentUserId !== profile.id) {
      const { data: followData } = await supabase
        .from("follows")
        .select("*")
        .eq("follower", currentUserId)
        .eq("following", profile.id)
        .maybeSingle();

      setIsFollowing(!!followData);
    }
  }, [profile?.id, currentUserId]);

  // Real-time subscription for follower/following counts and lists
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel(`profile-realtime-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'follows',
          filter: `following=eq.${profile.id}`,
        },
        async () => {
          // Refetch follower count when someone follows/unfollows this profile
          const { count } = await supabase
            .from("follows")
            .select("*", { count: "exact", head: true })
            .eq("following", profile.id);
          setFollowerCount(count || 0);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'follows',
          filter: `follower=eq.${profile.id}`,
        },
        async () => {
          // Refetch following count when this profile follows/unfollows someone
          const { count } = await supabase
            .from("follows")
            .select("*", { count: "exact", head: true })
            .eq("follower", profile.id);
          setFollowingCount(count || 0);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'lists',
          filter: `user_id=eq.${profile.id}`,
        },
        () => {
          // Reload lists when a new list is created
          reloadLists();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'lists',
          filter: `user_id=eq.${profile.id}`,
        },
        () => {
          // Reload lists when a list is deleted
          reloadLists();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, reloadLists]);

  const handleSignOut = async () => {
    localStorage.removeItem("sleeves-onboarding-complete");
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
      
      // Clear onboarding flag and sign out locally after successful deletion
      localStorage.removeItem("sleeves-onboarding-complete");
      await supabase.auth.signOut();
      
      toast.success("Account deleted");
      navigate("/");
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete account");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirmInEdit(false);
      setEditSheetOpen(false);
    }
  };

  const handleEditProfile = () => {
    if (profile) {
      setEditedUsername(profile.username);
      setEditedFirstName(profile.first_name || "");
      setEditedLastName(profile.last_name || "");
      setAvatarFile(null);
      setEditSheetOpen(true);
    }
  };

  /**
   * Saves profile changes including username, name, and avatar.
   * 
   * Security measures:
   * - Validates file type (images only)
   * - Validates file size (max 5MB)
   * - Sanitizes file extension to prevent path traversal
   * - Uses user ID in file path to ensure users can only upload to their own folder
   * 
   * @throws Error if validation fails or upload/update fails
   */
  const handleSaveProfile = async () => {
    if (!currentUserId || !profile) return;

    // Validate inputs
    const usernameResult = validateInput(usernameSchema, editedUsername);
    if (isValidationError(usernameResult)) {
      toast.error(usernameResult.error);
      return;
    }

    const firstNameResult = validateInput(profileNameSchema, editedFirstName);
    if (isValidationError(firstNameResult)) {
      toast.error(firstNameResult.error);
      return;
    }

    const lastNameResult = validateInput(profileNameSchema, editedLastName);
    if (isValidationError(lastNameResult)) {
      toast.error(lastNameResult.error);
      return;
    }

    setIsSaving(true);
    try {
      let avatarUrl = profile.avatar_url;

      // Upload avatar if selected
      if (avatarFile) {
        // Validate file type (only images) - prevents malicious file uploads
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(avatarFile.type)) {
          toast.error("Please upload a valid image file (JPEG, PNG, GIF, or WebP)");
          setIsSaving(false);
          return;
        }

        // Validate file size (max 5MB) - prevents storage abuse
        const maxSize = 5 * 1024 * 1024; // 5MB in bytes
        if (avatarFile.size > maxSize) {
          toast.error("Image size must be less than 5MB");
          setIsSaving(false);
          return;
        }

        // Safely extract file extension - handles files without extensions
        const fileNameParts = avatarFile.name.split('.');
        const fileExt = fileNameParts.length > 1 
          ? fileNameParts[fileNameParts.length - 1].toLowerCase() 
          : 'jpg'; // Default to jpg if no extension
        
        // Sanitize extension (only allow alphanumeric) - prevents path traversal attacks
        const sanitizedExt = fileExt.replace(/[^a-z0-9]/g, '') || 'jpg';
        
        // Create safe filename with timestamp - ensures unique filenames
        // Path structure: {userId}/{timestamp}.{ext} - RLS policies ensure users can only access their own folder
        const timestamp = Date.now();
        const fileName = `${currentUserId}/${timestamp}.${sanitizedExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, avatarFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);
        
        if (!publicUrl) {
          throw new Error("Failed to get public URL for uploaded image");
        }
        
        avatarUrl = publicUrl;
      }

      // Update profile with validated data
      const { error } = await supabase
        .from('profiles')
        .update({
          username: usernameResult.data,
          first_name: firstNameResult.data,
          last_name: lastNameResult.data,
          avatar_url: avatarUrl,
        })
        .eq('id', currentUserId);

      if (error) throw error;

      setProfile({ 
        ...profile, 
        username: usernameResult.data, 
        first_name: firstNameResult.data,
        last_name: lastNameResult.data,
        avatar_url: avatarUrl 
      });
      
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
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!profile) {
    return (
      <div className="py-8 text-center text-muted-foreground">Profile not found</div>
    );
  }

  return (
    <Tabs value={searchParams.get("tab") || "currents"} onValueChange={(value) => setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set("tab", value);
      return next;
    })}>
      <div className="p-4 md:p-8">
        <div className="mb-8">
          {/* Mobile: stacked centered layout, Desktop: side-by-side */}
          <div className="flex flex-col items-center text-center md:flex-row md:items-start md:text-left md:justify-between mb-4">
            <div className="flex flex-col items-center md:flex-row md:items-start gap-4">
              <Avatar className="w-24 h-24 md:w-20 md:h-20">
                {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
                <AvatarFallback className={`text-2xl text-white ${getAvatarColor(profile.id)}`}>
                  {profile.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold mb-2">
                  {(() => {
                    const realName = [profile.first_name, profile.last_name].filter(Boolean).join(" ");
                    return realName ? (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="cursor-default">{profile.username}</span>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{realName}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      profile.username
                    );
                  })()}
                </h1>
                <div className="flex gap-4 text-sm text-muted-foreground justify-center md:justify-start">
                  <button
                    onClick={() => { setFollowersModalType("followers"); setFollowersModalOpen(true); }}
                    className="hover:text-foreground transition-colors"
                  >
                    <strong className="font-semibold text-foreground">{followerCount}</strong> followers
                  </button>
                  <button 
                    onClick={() => { setFollowersModalType("following"); setFollowersModalOpen(true); }}
                    className="hover:text-foreground transition-colors"
                  >
                    <strong className="font-semibold text-foreground">{followingCount}</strong> following
                  </button>
                </div>
                {profile.bio && <p className="mt-2">{profile.bio}</p>}
              </div>
            </div>
            
            {/* Action buttons and tabs - centered on mobile, right-aligned on desktop */}
            <div className="mt-4 md:mt-0 flex flex-col items-center md:items-end gap-4">
              {currentUserId === profile.id ? (
                <TooltipProvider>
                  <div className="flex gap-2 justify-center">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={handleEditProfile}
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
                          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                          className={theme === "dark" ? "bg-accent w-auto px-2 gap-1" : ""}
                        >
                          <Moon className="w-4 h-4" />
                          {theme === "dark" && <Check className="w-3 h-3" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{theme === "dark" ? "Light mode" : "Dark mode"}</p>
                      </TooltipContent>
                    </Tooltip>
                    
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={handleSignOut}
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
                  onFollowChange={refetchFollowState}
                />
              )}
              
              {/* Tabs in header on desktop only */}
              <div className="hidden md:block">
                <TabsList>
                  <TabsTrigger value="currents">Currents</TabsTrigger>
                  <TabsTrigger value="favorites">Favorites</TabsTrigger>
                  <TabsTrigger value="lists">Lists</TabsTrigger>
                </TabsList>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile tabs only */}
        <div className="flex justify-center mb-6 md:hidden">
          <TabsList>
            <TabsTrigger value="currents">Currents</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="lists">Lists</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="favorites" className="mt-6">
          <ProfileAlbumsTab
            albums={favorites}
            onAlbumClick={(slug) => navigate(`/album/${slug}`)}
            emptyMessage="No favorites yet"
            tabType="favorites"
            onFavoriteRemoved={(id) => setFavorites(prev => prev.filter(a => a.id !== id))}
            onCurrentRemoved={(id) => setCurrent(prev => prev.filter(a => a.id !== id))}
          />
        </TabsContent>
        <TabsContent value="currents" className="mt-6">
          <ProfileAlbumsTab
            albums={current}
            onAlbumClick={(slug) => navigate(`/album/${slug}`)}
            emptyMessage="No currents yet"
            tabType="current"
            onFavoriteRemoved={(id) => setFavorites(prev => prev.filter(a => a.id !== id))}
            onCurrentRemoved={(id) => setCurrent(prev => prev.filter(a => a.id !== id))}
          />
        </TabsContent>
        <TabsContent value="lists" className="mt-6">
          {lists.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No lists yet</p>
              {currentUserId === profile.id && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setCreateListOpen(true)}
                  className="mt-3"
                >
                  New
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0 -mt-[1px]">
              {/* Add List card - only for own profile */}
              {currentUserId === profile.id && (
                <button
                  type="button"
                  onClick={() => setCreateListOpen(true)}
                  className="block cursor-pointer hover:bg-hover-overlay transition-colors duration-500 ease-in-out px-4 py-8 sm:px-6 sm:py-10 md:py-16 md:px-10 bg-background text-left border border-border -mr-[1px] -mb-[1px] gradient-border-grid hover:z-10 focus-within:z-10"
                >
                  <div className="aspect-square bg-muted mx-auto mb-3 max-w-32 sm:max-w-36 md:max-w-40 flex items-center justify-center text-foreground">
                    <ListPlus className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-xs md:text-sm text-muted-foreground">&nbsp;</p>
                    <p className="text-sm md:text-base font-medium truncate">New list</p>
                    <p className="text-xs md:text-sm text-muted-foreground">&nbsp;</p>
                  </div>
                </button>
              )}
              {lists.map((list) => (
                <ListCard
                  key={list.id}
                  id={list.id}
                  title={list.title}
                  artworkUrl={list.artwork_url}
                  albumCount={list.album_count}
                  ownerUsername={list.profiles?.username}
                  href={`/list/${list.id}`}
                  onClick={(e) => navigate(`/list/${list.id}`)}
                />
              ))}
            </div>
          )}
        </TabsContent>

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

      {/* Edit Review Dialog (own profile) */}
      {editingReview && (
        <Dialog open={editReviewOpen} onOpenChange={(open) => {
          if (!open) {
            setShowReviewDeleteConfirm(false);
          }
          setEditReviewOpen(open);
        }}>
          <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
            {showReviewDeleteConfirm ? (
              <>
                <DialogHeader>
                  <DialogTitle>Delete review</DialogTitle>
                  <DialogDescription>
                    This action cannot be undone. This will permanently delete your review.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex-row justify-start">
                  <Button 
                    size="sm" 
                    onClick={async () => {
                      setIsDeletingReview(true);
                      try {
                        await supabase
                          .from("reviews")
                          .delete()
                          .eq("id", editingReview.id);
                        toast.success("Review deleted");
                        loadProfile();
                        setEditReviewOpen(false);
                      } catch (error) {
                        console.error("Error deleting review:", error);
                        toast.error("Failed to delete review");
                      } finally {
                        setIsDeletingReview(false);
                        setShowReviewDeleteConfirm(false);
                      }
                    }}
                    disabled={isDeletingReview}
                  >
                    {isDeletingReview ? "Deleting..." : "Delete"}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowReviewDeleteConfirm(false)}
                  >
                    Cancel
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>Edit review</DialogTitle>
                </DialogHeader>
                <div className="mt-6">
                  <ReviewForm
                    initialRating={editingReview.rating}
                    initialBody={editingReview.body || ""}
                    onSubmit={async (rating, body) => {
                      if (!currentUserId) return;
                      try {
                        await supabase
                          .from("reviews")
                          .update({ rating, body: body || null })
                          .eq("id", editingReview.id);
                        toast.success("Review saved");
                        loadProfile();
                        setEditReviewOpen(false);
                      } catch (error) {
                        console.error("Error updating review:", error);
                        toast.error("Failed to save review");
                      }
                    }}
                    onCancel={() => setEditReviewOpen(false)}
                    onDelete={() => setShowReviewDeleteConfirm(true)}
                  />
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* Review Detail Sheet (other user's profile) */}
      {selectedReview && (
        <ReviewDetailSheet
          open={reviewDetailOpen}
          onOpenChange={setReviewDetailOpen}
          review={selectedReview}
          album={selectedReview.albums}
          user={{ 
            id: profile.id,
            username: profile.username,
            avatar_url: profile.avatar_url
          }}
        />
      )}

      {/* Edit Profile Dialog */}
      <Dialog open={editSheetOpen} onOpenChange={(open) => {
        if (!open) {
          setShowDeleteConfirmInEdit(false);
        }
        setEditSheetOpen(open);
      }}>
        <DialogContent className="sm:max-w-md overflow-y-auto max-h-[90vh]">
          {showDeleteConfirmInEdit ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete account</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete your account and remove all of your data including reviews, lists, and favorites.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex-row justify-start">
                <Button 
                  size="sm"
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirmInEdit(false)}>
                  Cancel
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Edit profile</DialogTitle>
              </DialogHeader>
              
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="first-name">First name</Label>
                    <Input
                      id="first-name"
                      value={editedFirstName}
                      onChange={(e) => setEditedFirstName(e.target.value)}
                      placeholder="First name"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="last-name">Last name</Label>
                    <Input
                      id="last-name"
                      value={editedLastName}
                      onChange={(e) => setEditedLastName(e.target.value)}
                      placeholder="Last name"
                      className="mt-2"
                    />
                  </div>
                </div>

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

                {/* Plan Section - Hidden for now, ready for Stripe integration
                <div>
                  <Label>Plan</Label>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div className="border border-border rounded-md overflow-hidden">
                      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                        <h4 className="font-semibold text-sm">Free</h4>
                        <Check className="w-4 h-4" />
                      </div>
                      <div className="divide-y divide-border text-xs text-muted-foreground border-b border-border">
                        <p className="px-4 py-2">5 lists</p>
                        <p className="px-4 py-2">Basic stats</p>
                        <p className="px-4 py-2">Community access</p>
                      </div>
                    </div>
                    <div className="border border-border rounded-md overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                        <h4 className="font-semibold text-sm">Plus</h4>
                        <span className="text-xs text-muted-foreground">$10/yr</span>
                      </div>
                      <div className="divide-y divide-border text-xs text-muted-foreground">
                        <p className="px-4 py-2">Unlimited lists</p>
                        <p className="px-4 py-2">Advanced stats</p>
                        <p className="px-4 py-2">Priority support</p>
                      </div>
                      <div className="px-4 py-3 border-t border-border">
                        <Button variant="outline" size="xs" className="w-full">
                          Upgrade
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
                */}

                <div className="flex justify-between w-full">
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
                  <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirmInEdit(true)}>
                    Delete account
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Followers/Following Modal */}
      <FollowersModal
        open={followersModalOpen}
        onOpenChange={setFollowersModalOpen}
        profileUserId={profile.id}
        type={followersModalType}
        currentUserId={currentUserId}
        onFollowChange={refetchFollowState}
      />
      </div>
    </Tabs>
  );
};

export default Profile;
