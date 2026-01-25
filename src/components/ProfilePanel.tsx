import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import FollowButton from "@/components/FollowButton";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { getAvatarColor } from "@/lib/avatar-utils";
import { usernameSchema, profileNameSchema, validateInput, isValidationError } from "@/lib/validation";
import { toast } from "sonner";

interface FollowUser {
  id: string;
  username: string;
  avatar_url: string | null;
  isFollowedByCurrentUser?: boolean;
}

interface ProfilePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: {
    id: string;
    username: string;
    avatar_url?: string;
    first_name?: string | null;
    last_name?: string | null;
  };
  currentUserId: string | null;
  isOwnProfile: boolean;
  initialTab?: "edit" | "followers" | "following";
  onFollowChange?: () => void;
  onProfileUpdated?: (profile: { username: string; first_name?: string | null; last_name?: string | null; avatar_url?: string }) => void;
  onSignOut?: () => void;
}

export function ProfilePanel({
  open,
  onOpenChange,
  profile,
  currentUserId,
  isOwnProfile,
  initialTab = "followers",
  onFollowChange,
  onProfileUpdated,
  onSignOut,
}: ProfilePanelProps) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(false);
  const showLoader = useStableLoading(loading);
  
  // Edit profile state
  const [editedUsername, setEditedUsername] = useState(profile.username);
  const [editedFirstName, setEditedFirstName] = useState(profile.first_name || "");
  const [editedLastName, setEditedLastName] = useState(profile.last_name || "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reset tab when panel opens
  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setEditedUsername(profile.username);
      setEditedFirstName(profile.first_name || "");
      setEditedLastName(profile.last_name || "");
      setShowDeleteConfirm(false);
    }
  }, [open, initialTab, profile]);

  // Load users when tab changes to followers/following
  useEffect(() => {
    if (open && (activeTab === "followers" || activeTab === "following")) {
      loadUsers(activeTab);
    }
  }, [open, activeTab, profile.id]);

  const loadUsers = async (type: "followers" | "following") => {
    setLoading(true);
    try {
      let usersList: FollowUser[] = [];
      
      if (type === "followers") {
        const { data, error } = await supabase
          .from("follows")
          .select("follower, profiles!follows_follower_fkey(id, username, avatar_url)")
          .eq("following", profile.id);

        if (error) throw error;
        usersList = data?.map((f: any) => f.profiles).filter(Boolean) || [];
      } else {
        const { data, error } = await supabase
          .from("follows")
          .select("following, profiles!follows_following_fkey(id, username, avatar_url)")
          .eq("follower", profile.id);

        if (error) throw error;
        usersList = data?.map((f: any) => f.profiles).filter(Boolean) || [];
      }

      if (currentUserId && usersList.length > 0) {
        const { data: followData } = await supabase
          .from("follows")
          .select("following")
          .eq("follower", currentUserId)
          .in("following", usersList.map(u => u.id));

        const followedIds = new Set(followData?.map(f => f.following) || []);
        usersList = usersList.map(user => ({
          ...user,
          isFollowedByCurrentUser: followedIds.has(user.id)
        }));
      }

      setUsers(usersList);
    } catch (error) {
      console.error("Error loading users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = (username: string) => {
    onOpenChange(false);
    navigate(`/u/${username}`);
  };

  const handleSaveProfile = async () => {
    if (!currentUserId) return;

    const usernameResult = validateInput(usernameSchema, editedUsername.trim());
    if (isValidationError(usernameResult)) {
      toast.error(usernameResult.error);
      return;
    }

    const firstNameResult = validateInput(profileNameSchema, editedFirstName.trim());
    if (isValidationError(firstNameResult)) {
      toast.error(`First name: ${firstNameResult.error}`);
      return;
    }

    const lastNameResult = validateInput(profileNameSchema, editedLastName.trim());
    if (isValidationError(lastNameResult)) {
      toast.error(`Last name: ${lastNameResult.error}`);
      return;
    }

    setIsSaving(true);
    try {
      let avatarUrl = profile.avatar_url;
      
      if (avatarFile) {
        const fileExt = avatarFile.name.split('.').pop();
        const filePath = `${currentUserId}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, avatarFile);
        
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);
        
        avatarUrl = publicUrl;
      }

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

      onProfileUpdated?.({
        username: usernameResult.data,
        first_name: firstNameResult.data,
        last_name: lastNameResult.data,
        avatar_url: avatarUrl,
      });
      
      toast.success("Profile updated");
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!currentUserId) return;
    
    setIsDeleting(true);
    try {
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
      
      localStorage.removeItem("sleeves-onboarding-complete");
      await supabase.auth.signOut();
      
      toast.success("Account deleted");
      onOpenChange(false);
      navigate("/");
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete account");
    } finally {
      setIsDeleting(false);
    }
  };

  const renderUserList = (type: "followers" | "following") => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          {showLoader ? (
            <FullScreenLoader className="py-2" />
          ) : (
            <div className="py-4" aria-busy="true" />
          )}
        </div>
      );
    }

    if (users.length === 0) {
      return (
        <p className="text-sm text-muted-foreground py-4">
          {type === "followers" ? "No followers yet" : "Not following anyone yet"}
        </p>
      );
    }

    return (
      <div className="space-y-1">
        {users.map((user) => (
          <div 
            key={user.id}
            className="flex items-center gap-3 py-2"
          >
            <Avatar 
              className="w-10 h-10 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => handleUserClick(user.username)}
            >
              {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.username} />}
              <AvatarFallback className={`text-sm text-white ${getAvatarColor(user.id)}`}>
                {user.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div 
              className="flex-1 min-w-0 overflow-hidden cursor-pointer hover:text-foreground transition-colors"
              onClick={() => handleUserClick(user.username)}
            >
              <p className="text-sm font-medium truncate">{user.username}</p>
            </div>
            {currentUserId && currentUserId !== user.id && (
              <FollowButton
                profileUserId={user.id}
                currentUserId={currentUserId}
                initialIsFollowing={user.isFollowedByCurrentUser || false}
                onFollowChange={() => {
                  setUsers(prev => prev.map(u => 
                    u.id === user.id 
                      ? { ...u, isFollowedByCurrentUser: !u.isFollowedByCurrentUser }
                      : u
                  ));
                  onFollowChange?.();
                }}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={(open) => {
      if (!open) setShowDeleteConfirm(false);
      onOpenChange(open);
    }}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        {showDeleteConfirm ? (
          <div className="p-6 space-y-4">
            <SheetHeader>
              <SheetTitle>Delete account</SheetTitle>
              <SheetDescription>
                This action cannot be undone. This will permanently delete your account and remove all of your data.
              </SheetDescription>
            </SheetHeader>
            <div className="flex gap-2">
              <Button 
                size="sm"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="p-6 pb-0">
              <SheetHeader>
                <SheetTitle>{profile.username}</SheetTitle>
              </SheetHeader>
            </div>
            
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex flex-col flex-1 min-h-0">
              <div className="px-6 pt-4">
                <TabsList className="w-full">
                  {isOwnProfile && <TabsTrigger value="edit" className="flex-1">Profile</TabsTrigger>}
                  <TabsTrigger value="followers" className="flex-1">Followers</TabsTrigger>
                  <TabsTrigger value="following" className="flex-1">Following</TabsTrigger>
                </TabsList>
              </div>

              <ScrollArea className="flex-1">
                {isOwnProfile && (
                  <TabsContent value="edit" className="mt-0 p-6 space-y-4">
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

                    <div className="flex items-center justify-between">
                      <Label htmlFor="dark-mode">Dark mode</Label>
                      <Switch
                        id="dark-mode"
                        checked={theme === "dark"}
                        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                      />
                    </div>

                    <div className="flex justify-between w-full pt-4">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={handleSaveProfile}
                          disabled={isSaving || !editedUsername.trim()}
                        >
                          {isSaving ? "Saving..." : "Save"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={onSignOut}>
                          Sign out
                        </Button>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => setShowDeleteConfirm(true)}>
                        Delete account
                      </Button>
                    </div>
                  </TabsContent>
                )}

                <TabsContent value="followers" className="mt-0 p-6">
                  {renderUserList("followers")}
                </TabsContent>

                <TabsContent value="following" className="mt-0 p-6">
                  {renderUserList("following")}
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
