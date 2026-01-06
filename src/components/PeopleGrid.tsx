import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface Person {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface PeopleGridProps {
  people: Person[];
  emptyMessage?: string;
  /** Current user ID - if provided, shows follow button on hover */
  currentUserId?: string | null;
  /** Called when follow state changes */
  onFollowChange?: () => void;
}

// Avatar fallback colors - deterministic based on user id
const AVATAR_COLORS = [
  "bg-rose-500",
  "bg-amber-500", 
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-fuchsia-500",
];

const getAvatarColor = (id: string) => {
  // Simple hash to pick a consistent color per user
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash = hash & hash;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

/**
 * Grid component for displaying users (avatar + username + real name).
 * Used for Current and Favorite tabs on album pages, search results, and feed.
 */
const PeopleGrid = ({ 
  people, 
  emptyMessage = "No one yet",
  currentUserId,
  onFollowChange,
}: PeopleGridProps) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [hoveredPersonId, setHoveredPersonId] = useState<string | null>(null);
  const [followingMap, setFollowingMap] = useState<Map<string, boolean>>(new Map());
  const [loadingMap, setLoadingMap] = useState<Map<string, boolean>>(new Map());

  // Fetch follow status for all people when currentUserId is available
  useEffect(() => {
    if (!currentUserId || people.length === 0) return;

    const fetchFollowStatus = async () => {
      const personIds = people.map(p => p.id).filter(id => id !== currentUserId);
      if (personIds.length === 0) return;

      const { data } = await supabase
        .from("follows")
        .select("following")
        .eq("follower", currentUserId)
        .in("following", personIds);

      const newMap = new Map<string, boolean>();
      personIds.forEach(id => newMap.set(id, false));
      data?.forEach(f => newMap.set(f.following, true));
      setFollowingMap(newMap);
    };

    fetchFollowStatus();
  }, [currentUserId, people]);

  const handleToggleFollow = async (personId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!currentUserId) return;

    setLoadingMap(prev => new Map(prev).set(personId, true));
    const isFollowing = followingMap.get(personId) || false;

    try {
      if (isFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower", currentUserId)
          .eq("following", personId);

        if (error) throw error;
        setFollowingMap(prev => new Map(prev).set(personId, false));
        toast.success("Unfollowed");
      } else {
        const { error } = await supabase
          .from("follows")
          .insert({
            follower: currentUserId,
            following: personId,
          });

        if (error) throw error;
        setFollowingMap(prev => new Map(prev).set(personId, true));
        toast.success("Following");
      }
      onFollowChange?.();
    } catch (error) {
      console.error("Error toggling follow:", error);
      toast.error("Failed to update");
    } finally {
      setLoadingMap(prev => new Map(prev).set(personId, false));
    }
  };

  if (people.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">{emptyMessage}</div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {people.map((person) => {
        const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
        const isHovered = hoveredPersonId === person.id;
        const isFollowing = followingMap.get(person.id) || false;
        const isLoading = loadingMap.get(person.id) || false;
        const showFollowButton = currentUserId && currentUserId !== person.id && isHovered && !isMobile;

        const handlePersonClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          navigate(`/u/${person.username}`);
        };

        return (
          <a
            key={person.id}
            href={`/u/${person.username}`}
            onClick={handlePersonClick}
            onMouseEnter={() => setHoveredPersonId(person.id)}
            onMouseLeave={() => setHoveredPersonId(null)}
            className="relative flex flex-col items-center justify-center py-14 px-3 md:py-20 md:px-6 border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-hover-overlay transition-colors gradient-border-grid"
          >
            <Avatar className="w-12 h-12 md:w-14 md:h-14 mb-3">
              <AvatarImage src={person.avatar_url || undefined} alt="" />
              <AvatarFallback className={`text-lg md:text-xl text-white ${getAvatarColor(person.id)}`}>
                {person.username[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-0.5 text-center max-w-full">
              <p className="text-xs md:text-sm text-muted-foreground truncate">{person.username}</p>
              {realName && (
                <p className="text-sm md:text-base font-medium truncate">{realName}</p>
              )}
            </div>

            {/* Follow button on hover */}
            {showFollowButton && (
              <div className="absolute bottom-1 md:bottom-5 left-0 right-0 flex justify-center animate-fade-in-up">
                <Button
                  onClick={(e) => handleToggleFollow(person.id, e)}
                  disabled={isLoading}
                  size="sm"
                  variant="outline"
                  className={`transition-all duration-200 ${isFollowing ? "bg-accent text-accent-foreground" : ""}`}
                >
                  {isFollowing ? "Following" : "Follow"}
                  {isFollowing && <Check className="w-4 h-4 ml-1" />}
                </Button>
              </div>
            )}
          </a>
        );
      })}
    </div>
  );
};

export default PeopleGrid;
