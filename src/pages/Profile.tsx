import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, useCallback, useRef } from "react";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import AlbumGrid from "@/components/AlbumGrid";
import ListGrid from "@/components/ListGrid";
import ReviewGrid from "@/components/ReviewGrid";
import FollowButton from "@/components/FollowButton";
import CreateListDialog from "@/components/CreateListDialog";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import { FollowersModal } from "@/components/FollowersModal";
import ReviewForm from "@/components/ReviewForm";
import { ListPlus, UserPen, LogOut, Moon, Check, X, GripVertical } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { z } from "zod";

const listTitleSchema = z.string()
  .trim()
  .min(1, "Title cannot be empty")
  .max(100, "Title must be less than 100 characters");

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
  
  // Edit list state
  const [editListOpen, setEditListOpen] = useState(false);
  const [editingList, setEditingList] = useState<List | null>(null);
  const [editedListTitle, setEditedListTitle] = useState("");
  const [editedListAlbums, setEditedListAlbums] = useState<Album[]>([]);
  const [showListDeleteConfirm, setShowListDeleteConfirm] = useState(false);
  const [isSavingList, setIsSavingList] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const touchStartY = useRef<number>(0);
  const albumListRef = useRef<HTMLDivElement>(null);
  const dragTargetIndex = useRef<number | null>(null);
  const isDragging = useRef<boolean>(false);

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
        .select("*")
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      if (listsData) {
        // Fetch first album artwork and count for each list
        // This is done in parallel for all lists to improve performance
        const listsWithDetails = await Promise.all(
          listsData.map(async (list) => {
            // Get the first album in the list for cover artwork
            const { data: listItem } = await supabase
              .from("list_items")
              .select("albums(artwork_url)")
              .eq("list_id", list.id)
              .limit(1)
              .maybeSingle();
            
            // Get total album count for the list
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

  useEffect(() => {
    loadProfile();
    loadCurrentUser();
  }, [username, loadProfile, loadCurrentUser]);

  // Real-time subscription for follower/following counts
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel(`follows-${profile.id}`)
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
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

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

      // Update profile
      const { error } = await supabase
        .from('profiles')
        .update({
          username: editedUsername.trim(),
          first_name: editedFirstName.trim() || null,
          last_name: editedLastName.trim() || null,
          avatar_url: avatarUrl,
        })
        .eq('id', currentUserId);

      if (error) throw error;

      setProfile({ 
        ...profile, 
        username: editedUsername.trim(), 
        first_name: editedFirstName.trim() || null,
        last_name: editedLastName.trim() || null,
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

  // Edit list handlers
  const handleEditListClick = async (list: List) => {
    setEditingList(list);
    setEditedListTitle(list.title);
    setShowListDeleteConfirm(false);
    
    // Load albums for this list
    const { data: itemsData } = await supabase
      .from("list_items")
      .select("albums(*), position")
      .eq("list_id", list.id)
      .order("position", { ascending: true });
    
    if (itemsData) {
      setEditedListAlbums(itemsData.map((item: any) => item.albums).filter(Boolean));
    } else {
      setEditedListAlbums([]);
    }
    
    setEditListOpen(true);
  };

  const handleListSave = async () => {
    if (!editingList || !currentUserId) return;

    try {
      const validatedTitle = listTitleSchema.parse(editedListTitle);
      
      setIsSavingList(true);
      
      // Update title
      const { error: titleError } = await supabase
        .from("lists")
        .update({ title: validatedTitle })
        .eq("id", editingList.id)
        .eq("user_id", currentUserId);

      if (titleError) throw titleError;

      // Get original albums to find removed ones
      const { data: originalItems } = await supabase
        .from("list_items")
        .select("album_id")
        .eq("list_id", editingList.id);
      
      const originalAlbumIds = originalItems?.map(item => item.album_id) || [];
      const currentAlbumIds = editedListAlbums.map(a => a.id);
      const removedAlbumIds = originalAlbumIds.filter(id => !currentAlbumIds.includes(id));

      // Delete removed albums
      if (removedAlbumIds.length > 0) {
        await supabase
          .from("list_items")
          .delete()
          .eq("list_id", editingList.id)
          .in("album_id", removedAlbumIds);
      }

      // Update positions for remaining albums
      for (let i = 0; i < editedListAlbums.length; i++) {
        await supabase
          .from("list_items")
          .update({ position: i })
          .eq("list_id", editingList.id)
          .eq("album_id", editedListAlbums[i].id);
      }

      toast.success("List updated");
      loadProfile();
      setEditListOpen(false);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        console.error("Error updating list:", error);
        toast.error("Failed to update list");
      }
    } finally {
      setIsSavingList(false);
    }
  };

  const handleDeleteList = async () => {
    if (!editingList || !currentUserId) return;

    try {
      const { error } = await supabase
        .from("lists")
        .delete()
        .eq("id", editingList.id)
        .eq("user_id", currentUserId);

      if (error) throw error;

      toast.success("List deleted");
      loadProfile();
      setEditListOpen(false);
    } catch (error) {
      console.error("Error deleting list:", error);
      toast.error("Failed to delete list");
    }
  };

  const handleRemoveAlbum = (albumId: string) => {
    setEditedListAlbums(editedListAlbums.filter(album => album.id !== albumId));
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newAlbums = [...editedListAlbums];
    const draggedAlbum = newAlbums[draggedIndex];
    newAlbums.splice(draggedIndex, 1);
    newAlbums.splice(index, 0, draggedAlbum);
    setEditedListAlbums(newAlbums);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleTouchStart = (e: React.TouchEvent, index: number) => {
    e.preventDefault();
    touchStartY.current = e.touches[0].clientY;
    isDragging.current = true;
    dragTargetIndex.current = index;
    setDraggedIndex(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current || draggedIndex === null || !albumListRef.current) return;
    e.preventDefault();
    
    const touchY = e.touches[0].clientY;
    const albumItems = albumListRef.current.querySelectorAll('[data-album-item]');
    
    let newTargetIndex = draggedIndex;
    
    for (let i = 0; i < albumItems.length; i++) {
      const item = albumItems[i];
      const rect = item.getBoundingClientRect();
      const itemMiddle = rect.top + rect.height / 2;
      
      if (touchY < itemMiddle) {
        newTargetIndex = i;
        break;
      } else if (i === albumItems.length - 1) {
        newTargetIndex = albumItems.length - 1;
      }
    }
    
    if (newTargetIndex !== dragTargetIndex.current) {
      dragTargetIndex.current = newTargetIndex;
      
      const newAlbums = [...editedListAlbums];
      const draggedAlbum = newAlbums[draggedIndex];
      newAlbums.splice(draggedIndex, 1);
      newAlbums.splice(newTargetIndex, 0, draggedAlbum);
      setEditedListAlbums(newAlbums);
      setDraggedIndex(newTargetIndex);
    }
  };

  const handleTouchEnd = () => {
    isDragging.current = false;
    dragTargetIndex.current = null;
    setDraggedIndex(null);
  };

  // Edit review handler
  const handleEditReviewClick = (review: Review) => {
    setEditingReview(review);
    setShowReviewDeleteConfirm(false);
    setEditReviewOpen(true);
  };

  if (loading) {
    return <div className="py-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!profile) {
    return (
      <div className="py-8 text-center text-muted-foreground">Profile not found</div>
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
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                        className={`h-8 rounded-lg transition-all duration-200 ${theme === "dark" ? "bg-accent text-primary px-2 gap-1" : "w-8"}`}
                      >
                        <Moon className="w-4 h-4 flex-shrink-0" />
                        {theme === "dark" && <Check className="w-3 h-3 flex-shrink-0" />}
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
            onAlbumClick={(slug) => navigate(`/album/${slug}`)}
            emptyMessage="No favorites yet."
            onActionComplete={loadProfile}
          />
        </TabsContent>
        <TabsContent value="current" className="mt-6">
          <AlbumGrid 
            albums={current} 
            onAlbumClick={(slug) => navigate(`/album/${slug}`)}
            emptyMessage="No currents yet."
            onActionComplete={loadProfile}
          />
        </TabsContent>
        <TabsContent value="lists" className="mt-6">
          <ListGrid
            lists={lists}
            onListClick={(listId) => navigate(`/list/${listId}`)}
            emptyMessage="No lists yet."
            isOwner={currentUserId === profile.id}
            onEditClick={handleEditListClick}
          />
        </TabsContent>
        <TabsContent value="reviews" className="mt-6">
          <ReviewGrid
            reviews={reviews}
            variant="profile"
            onReviewClick={(review) => {
              const fullReview = reviews.find(r => r.id === review.id);
              if (fullReview) {
                if (currentUserId === profile.id) {
                  // For owners, open edit modal
                  handleEditReviewClick(fullReview);
                } else {
                  // For non-owners, show review detail sheet
                  setSelectedReview(fullReview);
                  setReviewDetailOpen(true);
                }
              }
            }}
            emptyMessage="No reviews yet."
            isOwner={currentUserId === profile.id}
            onEditClick={handleEditReviewClick}
            onGoToAlbum={(review) => {
              const slug = review.albums?.slug;
              if (slug) {
                navigate(`/album/${slug}`);
              }
            }}
          />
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

      {/* Edit List Dialog */}
      {editingList && (
        <Dialog open={editListOpen} onOpenChange={(open) => {
          if (!open) {
            setShowListDeleteConfirm(false);
          }
          setEditListOpen(open);
        }}>
          <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>{showListDeleteConfirm ? "Delete list" : "Edit list"}</DialogTitle>
            </DialogHeader>
            
            {showListDeleteConfirm ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to delete this list? This action cannot be undone.
                </p>
                <div className="flex gap-2 pt-6">
                  <Button size="sm" onClick={handleDeleteList}>
                    Delete
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowListDeleteConfirm(false)}>
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto -mx-6 px-6">
                  <div className="mt-6 space-y-6">
                    <div>
                      <label className="text-sm font-medium block">Name</label>
                      <Input
                        value={editedListTitle}
                        onChange={(e) => setEditedListTitle(e.target.value)}
                        placeholder="List name"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium block">Albums</label>
                      {editedListAlbums.length === 0 ? (
                        <p className="text-sm text-muted-foreground mt-2">No albums yet.</p>
                      ) : (
                        <>
                          <p className="text-sm text-muted-foreground mt-1">Drag to reorder. First album is the cover.</p>
                          <div ref={albumListRef} className="border rounded-md overflow-hidden mt-2">
                            {editedListAlbums.map((album, index) => (
                              <div 
                                key={album.id}
                                data-album-item
                                className={`flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 border-b last:border-b-0 bg-background touch-none
                                  ${draggedIndex === index ? 'opacity-60 bg-muted' : ''}
                                `}
                                draggable
                                onDragStart={() => handleDragStart(index)}
                                onDragOver={(e) => handleDragOver(e, index)}
                                onDragEnd={handleDragEnd}
                                onTouchStart={(e) => handleTouchStart(e, index)}
                                onTouchMove={handleTouchMove}
                                onTouchEnd={handleTouchEnd}
                              >
                                <GripVertical className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0 text-muted-foreground cursor-grab active:cursor-grabbing" />
                                {album.artwork_url && (
                                  <img src={album.artwork_url} alt={album.album_title} className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 object-cover rounded-sm" />
                                )}
                                <div className="flex-1 min-w-0 overflow-hidden">
                                  <p className="text-xs sm:text-sm font-medium truncate">{album.album_title}</p>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{album.artist_name}</p>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="flex-shrink-0 h-7 w-7 sm:h-8 sm:w-8"
                                  onClick={() => handleRemoveAlbum(album.id)}
                                >
                                  <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between w-full pt-6">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={async () => {
                        await handleListSave();
                      }}
                      disabled={isSavingList}
                    >
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditListOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setShowListDeleteConfirm(true)}>
                    Delete list
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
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
        onFollowChange={loadProfile}
      />
    </div>
  );
};

export default Profile;
