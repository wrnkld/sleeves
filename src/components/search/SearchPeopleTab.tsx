import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getAvatarColor } from "@/lib/avatar-utils";
import FullScreenLoader from "@/components/FullScreenLoader";

interface PersonResult {
  id: string;
  username: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

interface Props {
  loading: boolean;
  showSearchLoader: boolean;
  peopleResults: PersonResult[];
  currentUserId: string | null;
}

export default function SearchPeopleTab({ loading, showSearchLoader, peopleResults, currentUserId }: Props) {
  const [followingMap, setFollowingMap] = useState<Map<string, boolean>>(new Map());
  const [loadingMap, setLoadingMap] = useState<Map<string, boolean>>(new Map());

  useEffect(() => {
    if (!currentUserId || peopleResults.length === 0) return;
    const ids = peopleResults.map(p => p.id).filter(id => id !== currentUserId);
    if (ids.length === 0) return;

    supabase
      .from("follows")
      .select("following")
      .eq("follower", currentUserId)
      .in("following", ids)
      .then(({ data }) => {
        const map = new Map<string, boolean>();
        ids.forEach(id => map.set(id, false));
        data?.forEach(f => map.set(f.following, true));
        setFollowingMap(map);
      });
  }, [currentUserId, peopleResults]);

  const toggleFollow = async (personId: string) => {
    if (!currentUserId) return;
    setLoadingMap(prev => new Map(prev).set(personId, true));
    const isFollowing = followingMap.get(personId) || false;
    try {
      if (isFollowing) {
        const { error } = await supabase.from("follows").delete().eq("follower", currentUserId).eq("following", personId);
        if (error) throw error;
        setFollowingMap(prev => new Map(prev).set(personId, false));
      } else {
        const { error } = await supabase.from("follows").insert({ follower: currentUserId, following: personId });
        if (error) throw error;
        setFollowingMap(prev => new Map(prev).set(personId, true));
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to update");
    } finally {
      setLoadingMap(prev => new Map(prev).set(personId, false));
    }
  };

  if (loading) {
    return showSearchLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (peopleResults.length === 0) {
    return <div className="py-8 text-center text-muted-foreground">No people found</div>;
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {peopleResults.map((person) => {
        const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
        const isFollowing = followingMap.get(person.id) || false;
        const isLoading = loadingMap.get(person.id) || false;
        const showFollow = currentUserId && currentUserId !== person.id;

        return (
          <li key={person.id}>
            <Link
              to={`/u/${person.username}`}
              className="flex items-center gap-3 py-3 hover:bg-hover-overlay transition-colors px-2 -mx-2"
            >
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarImage src={person.avatar_url || undefined} alt="" />
                <AvatarFallback className={`text-xs text-white ${getAvatarColor(person.id)}`}>
                  {person.username[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                {realName && <p className="text-sm font-medium truncate">{realName}</p>}
                <p className="text-xs text-muted-foreground truncate">@{person.username}</p>
              </div>
              {showFollow && (
                <Button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFollow(person.id); }}
                  disabled={isLoading}
                  variant="outline"
                  size="sm"
                  className={isFollowing ? "bg-accent text-primary" : ""}
                >
                  {isFollowing ? "Following" : "Follow"}
                </Button>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
