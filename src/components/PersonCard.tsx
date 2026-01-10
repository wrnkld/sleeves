import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { getAvatarColor } from "@/lib/avatar-utils";

interface PersonCardProps {
  id: string;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  /** Current user ID - if provided, shows follow button on hover */
  currentUserId?: string | null;
  /** Called when follow state changes */
  onFollowChange?: () => void;
}

const PersonCard = ({
  id,
  username,
  firstName,
  lastName,
  avatarUrl,
  href,
  onClick,
  currentUserId,
  onFollowChange,
}: PersonCardProps) => {
  const isMobile = useIsMobile();
  const [isHovered, setIsHovered] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const realName = [firstName, lastName].filter(Boolean).join(" ");
  const showFollowButton = currentUserId && currentUserId !== id && isHovered && !isMobile;

  // Fetch follow status on mount when currentUserId is available
  useEffect(() => {
    if (!currentUserId || currentUserId === id) return;

    const fetchFollowStatus = async () => {
      const { data } = await supabase
        .from("follows")
        .select("id")
        .eq("follower", currentUserId)
        .eq("following", id)
        .maybeSingle();

      setIsFollowing(!!data);
    };

    fetchFollowStatus();
  }, [currentUserId, id]);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  const handleToggleFollow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!currentUserId) return;

    setIsLoading(true);

    try {
      if (isFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower", currentUserId)
          .eq("following", id);

        if (error) throw error;
        setIsFollowing(false);
        toast.success("Unfollowed");
      } else {
        const { error } = await supabase
          .from("follows")
          .insert({
            follower: currentUserId,
            following: id,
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
      setIsLoading(false);
    }
  };

  return (
    <a
      href={href || "#"}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col items-center justify-center py-14 px-3 md:py-20 md:px-6 border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-hover-overlay transition-colors duration-500 ease-in-out gradient-border-grid hover:z-10 focus-within:z-10"
    >
      <Avatar className="w-12 h-12 md:w-14 md:h-14 mb-3">
        <AvatarImage src={avatarUrl || undefined} alt="" />
        <AvatarFallback className={`text-lg md:text-xl text-white ${getAvatarColor(id)}`}>
          {username[0]?.toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="space-y-0.5 text-center max-w-full">
        <p className="text-xs md:text-sm text-muted-foreground truncate">{username}</p>
        {realName && (
          <p className="text-sm md:text-base font-medium truncate">{realName}</p>
        )}
      </div>

      {/* Follow button on hover */}
      {showFollowButton && (
        <div className="absolute bottom-1 md:bottom-5 left-0 right-0 z-20 flex justify-center animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4 duration-300">
          <Button
            onClick={handleToggleFollow}
            disabled={isLoading}
            variant="outline"
            size="sm"
            className={isFollowing ? "bg-accent text-primary" : ""}
          >
            {isFollowing ? "Following" : "Follow"}
            {isFollowing && <Check className="w-4 h-4 flex-shrink-0" />}
          </Button>
        </div>
      )}
    </a>
  );
};

export default PersonCard;
