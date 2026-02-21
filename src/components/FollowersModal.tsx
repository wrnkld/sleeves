import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import FollowButton from "@/components/FollowButton";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { getAvatarColor } from "@/lib/avatar-utils";


interface FollowUser {
  id: string;
  username: string;
  avatar_url: string | null;
  isFollowedByCurrentUser?: boolean;
}

interface FollowersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileUserId: string;
  type: "followers" | "following";
  currentUserId: string | null;
  onFollowChange?: () => void;
}

export function FollowersModal({
  open,
  onOpenChange,
  profileUserId,
  type,
  currentUserId,
  onFollowChange,
}: FollowersModalProps) {
  const navigate = useNavigate();
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);
  const showLoader = useStableLoading(loading);

  useEffect(() => {
    if (open) {
      loadUsers();
    }
  }, [open, profileUserId, type]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      type FollowWithProfile = { profiles: FollowUser | null };
      let usersList: FollowUser[] = [];
      
      if (type === "followers") {
        const { data, error } = await supabase
          .from("follows")
          .select("follower, profiles!follows_follower_fkey(id, username, avatar_url)")
          .eq("following", profileUserId);

        if (error) throw error;
        usersList = (data as unknown as FollowWithProfile[])
          ?.map((f) => f.profiles)
          .filter((p): p is FollowUser => p != null) || [];
      } else {
        const { data, error } = await supabase
          .from("follows")
          .select("following, profiles!follows_following_fkey(id, username, avatar_url)")
          .eq("follower", profileUserId);

        if (error) throw error;
        usersList = (data as unknown as FollowWithProfile[])
          ?.map((f) => f.profiles)
          .filter((p): p is FollowUser => p != null) || [];
      }

      // Check which users the current user follows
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{type === "followers" ? "Followers" : "Following"}</DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {loading ? (
            showLoader ? (
              <FullScreenLoader className="py-2" />
            ) : (
              <div className="py-4" aria-busy="true" />
            )
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-2">
              {type === "followers" ? "No followers yet" : "Not following anyone yet"}
            </p>
          ) : (
            <div className="border rounded-md overflow-hidden mt-2">
              {users.map((user) => (
                <div 
                  key={user.id}
                  className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 border-b last:border-b-0 bg-background"
                >
                  <Avatar 
                    className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => handleUserClick(user.username)}
                  >
                    {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.username} />}
                    <AvatarFallback className={`text-xs sm:text-sm text-white ${getAvatarColor(user.id)}`}>
                      {user.username[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div 
                    className="flex-1 min-w-0 overflow-hidden cursor-pointer hover:text-foreground transition-colors"
                    onClick={() => handleUserClick(user.username)}
                  >
                    <p className="text-xs sm:text-sm font-medium truncate">{user.username}</p>
                  </div>
                  {currentUserId && currentUserId !== user.id && (
                    <FollowButton
                      profileUserId={user.id}
                      currentUserId={currentUserId}
                      initialIsFollowing={user.isFollowedByCurrentUser || false}
                      onFollowChange={() => {
                        // Optimistic update - toggle the follow state locally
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
          )}
        </div>

        <DialogFooter className="flex-row justify-start pt-6">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}