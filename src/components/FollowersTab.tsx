import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

interface FollowersTabProps {
  profileUserId: string;
  type: "followers" | "following";
  currentUserId: string | null;
  onFollowChange?: () => void;
}

const FollowersTab = ({
  profileUserId,
  type,
  currentUserId,
  onFollowChange,
}: FollowersTabProps) => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);
  const showLoader = useStableLoading(loading);

  useEffect(() => {
    loadUsers();
  }, [profileUserId, type]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      let usersList: FollowUser[] = [];
      
      if (type === "followers") {
        const { data, error } = await supabase
          .from("follows")
          .select("follower, profiles!follows_follower_fkey(id, username, avatar_url)")
          .eq("following", profileUserId);

        if (error) throw error;
        usersList = data?.map((f: any) => f.profiles).filter(Boolean) || [];
      } else {
        const { data, error } = await supabase
          .from("follows")
          .select("following, profiles!follows_following_fkey(id, username, avatar_url)")
          .eq("follower", profileUserId);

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
    navigate(`/u/${username}`);
  };

  if (loading) {
    return showLoader ? <FullScreenLoader className="py-8" /> : <div className="py-8" aria-busy="true" />;
  }

  if (users.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        {type === "followers" ? "No followers yet" : "Not following anyone yet"}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {users.map((user) => (
        <div key={user.id} className="group">
          <div 
            onClick={() => handleUserClick(user.username)}
            className="aspect-square bg-tile-surface p-8 sm:p-10 md:p-12 lg:p-14 transition-colors duration-300 cursor-pointer group-hover:bg-tile-surface/80 flex items-center justify-center"
          >
            <Avatar className="w-full h-full max-w-24 max-h-24">
              {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.username} />}
              <AvatarFallback className={`text-3xl text-white ${getAvatarColor(user.id)}`}>
                {user.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="flex items-start justify-between gap-2 pt-3 px-1">
            <button 
              onClick={() => handleUserClick(user.username)}
              className="text-sm font-medium truncate hover:text-muted-foreground transition-colors text-left"
            >
              {user.username}
            </button>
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
        </div>
      ))}
    </div>
  );
};

export default FollowersTab;
