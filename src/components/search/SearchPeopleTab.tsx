import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getAvatarColor } from "@/lib/avatar-utils";
import { GRID_CLASSES } from "@/lib/grid-classes";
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
  const navigate = useNavigate();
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
    <div className={GRID_CLASSES}>
      {peopleResults.map((person, index) => {
        const realName = [person.first_name, person.last_name].filter(Boolean).join(" ");
        const isFollowing = followingMap.get(person.id) || false;
        const isLoading = loadingMap.get(person.id) || false;
        const showFollow = currentUserId && currentUserId !== person.id;

        const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          navigate(`/u/${person.username}`);
        };

        return (
          <div
            key={person.id}
            className="opacity-0 animate-fade-in-up"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <a
              href={`/u/${person.username}`}
              onClick={handleClick}
              className="block group"
            >
              <div className="aspect-square bg-tile-surface p-12 sm:p-14 md:p-16 lg:p-[4.5rem] transition-all duration-300 group-hover:bg-accent">
                <div className="aspect-square w-full shadow-lg shadow-black/10 dark:shadow-black/25">
                  <Avatar className="w-full h-full rounded-none">
                    <AvatarImage src={person.avatar_url || undefined} alt="" className="object-cover" />
                    <AvatarFallback className={`w-full h-full rounded-none text-4xl text-white ${getAvatarColor(person.id)}`}>
                      {person.username[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>

              <div className="pt-3 pb-4 px-1 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {realName && <p className="text-sm font-medium truncate">{realName}</p>}
                  <p className="text-sm text-muted-foreground truncate">@{person.username}</p>
                </div>
                {showFollow && (
                  <Button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFollow(person.id); }}
                    disabled={isLoading}
                    variant="outline"
                    size="sm"
                    className="border-border flex-shrink-0"
                  >
                    {isFollowing ? "Unfollow" : "Follow"}
                  </Button>
                )}
              </div>
            </a>
          </div>
        );
      })}
    </div>
  );
}
