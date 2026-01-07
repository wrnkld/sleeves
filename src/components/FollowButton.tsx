import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check } from "lucide-react";

interface FollowButtonProps {
  profileUserId: string;
  currentUserId: string;
  initialIsFollowing: boolean;
  onFollowChange?: () => void;
}

const FollowButton = ({ 
  profileUserId, 
  currentUserId, 
  initialIsFollowing,
  onFollowChange 
}: FollowButtonProps) => {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);

  useEffect(() => {
    setIsFollowing(initialIsFollowing);
  }, [initialIsFollowing]);
  const [loading, setLoading] = useState(false);

  const handleToggleFollow = async () => {
    setLoading(true);
    try {
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower", currentUserId)
          .eq("following", profileUserId);

        if (error) throw error;
        setIsFollowing(false);
        toast.success("Unfollowed");
      } else {
        // Follow
        const { error } = await supabase
          .from("follows")
          .insert({
            follower: currentUserId,
            following: profileUserId,
          });

        if (error) throw error;
        setIsFollowing(true);
        toast.success("Following");
      }
      onFollowChange?.();
    } catch (error) {
      console.error("Error toggling follow:", error);
      toast.error("Failed to update");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleToggleFollow}
      disabled={loading}
      variant="outline"
      className={`h-8 rounded-lg transition-colors duration-200 border-border ${isFollowing ? "bg-accent text-primary px-3 gap-2" : "px-3"}`}
    >
      {isFollowing ? "Following" : "Follow"}
      {isFollowing && <Check className="w-4 h-4 flex-shrink-0" />}
    </Button>
  );
};

export default FollowButton;
