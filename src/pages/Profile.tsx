import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fetchListDetails } from "@/lib/list-utils";
import { getAvatarColor } from "@/lib/avatar-utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AlbumCard from "@/components/AlbumCard";
import ListCard from "@/components/ListCard";
import CreateListDialog from "@/components/CreateListDialog";
import { ProfilePanelContent } from "@/components/ProfilePanelContent";
import { RightPanelLayout } from "@/components/RightPanel";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { toast } from "sonner";
import { useAlbumModal } from "@/contexts/AlbumModalContext";
import { useHeader } from "@/contexts/HeaderContext";

interface Profile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  first_name?: string | null;
  last_name?: string | null;
}

interface StatusWithAlbum {
  id: string;
  type: "favorite" | "current";
  created_at: string;
  album: {
    id: string;
    album_title: string;
    artist_name: string;
    year?: number;
    artwork_url?: string | null;
    slug: string;
    apple_music_id?: string;
  };
}

interface List {
  id: string;
  title: string;
  created_at: string;
  artwork_url?: string | null;
  artwork_stack?: string[];
  album_count?: number;
}

// Unified grid item type
type GridItem = 
  | { type: "album"; created_at: string; data: StatusWithAlbum }
  | { type: "list"; created_at: string; data: List };

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { openAlbum } = useAlbumModal();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [statuses, setStatuses] = useState<StatusWithAlbum[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<"edit" | "followers" | "following">("followers");
  const showLoader = useStableLoading(loading);

  // Set document title
  useDocumentTitle(profile ? `@${profile.username}` : null);

  const isOwnProfile = currentUserId === profile?.id;

  // Merge statuses and lists into a unified grid, sorted by created_at descending
  const gridItems = useMemo<GridItem[]>(() => {
    const albumItems: GridItem[] = statuses.map((s) => ({
      type: "album" as const,
      created_at: s.created_at,
      data: s,
    }));
    const listItems: GridItem[] = lists.map((l) => ({
      type: "list" as const,
      created_at: l.created_at,
      data: l,
    }));
    return [...albumItems, ...listItems].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [statuses, lists]);

  const loadCurrentUser = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setCurrentUserId(user.id);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load all statuses (favorites and currents) with created_at
      const { data: statusesData } = await supabase
        .from("statuses")
        .select("id, type, created_at, albums(*)")
        .eq("user_id", profileData.id)
        .in("type", ["favorite", "current"])
        .order("created_at", { ascending: false });

      if (statusesData) {
        const mappedStatuses: StatusWithAlbum[] = statusesData
          .filter((s: any) => s.albums)
          .map((s: any) => ({
            id: s.id,
            type: s.type as "favorite" | "current",
            created_at: s.created_at,
            album: s.albums,
          }));
        setStatuses(mappedStatuses);
      }

      // Load lists with artwork and counts
      const { data: listsData } = await supabase
        .from("lists")
        .select("id, title, created_at")
        .eq("user_id", profileData.id)
        .order("created_at", { ascending: false });

      if (listsData) {
        const listIds = listsData.map((list) => list.id);
        const detailsMap = await fetchListDetails(listIds);
        
        const listsWithDetails = listsData.map((list) => {
          const details = detailsMap.get(list.id);
          return {
            ...list,
            artwork_url: details?.artwork_url || null,
            artwork_stack: details?.artwork_stack || [],
            album_count: details?.album_count || 0,
          };
        });
        setLists(listsWithDetails);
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
      .select("id, title, created_at")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false });

    if (listsData) {
      const listIds = listsData.map((list) => list.id);
      const detailsMap = await fetchListDetails(listIds);
      
      const listsWithDetails = listsData.map((list) => {
        const details = detailsMap.get(list.id);
        return {
          ...list,
          artwork_url: details?.artwork_url || null,
          artwork_stack: details?.artwork_stack || [],
          album_count: details?.album_count || 0,
        };
      });
      setLists(listsWithDetails);
    }
  }, [profile?.id]);

  // Lightweight refetch for follow changes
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
  }, [profile?.id]);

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
        () => reloadLists()
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'lists',
          filter: `user_id=eq.${profile.id}`,
        },
        () => reloadLists()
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

  const openPanel = (tab: "edit" | "followers" | "following") => {
    setPanelTab(tab);
    setPanelOpen(true);
  };

  const { setHeader, clearHeader } = useHeader();

  // Set header title when profile loads
  useEffect(() => {
    if (profile?.username) {
      setHeader({ 
        title: `@${profile.username}`,
        onClick: isOwnProfile ? () => openPanel("edit") : undefined
      });
    }
    return () => clearHeader();
  }, [profile?.username, isOwnProfile, setHeader, clearHeader]);

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!profile) {
    return (
      <div className="py-8 text-center text-muted-foreground">Profile not found</div>
    );
  }

  const panelTitle = panelTab === "edit" ? "Edit Profile" : profile.username;

  return (
    <RightPanelLayout
      open={panelOpen}
      onOpenChange={setPanelOpen}
      title={panelTitle}
      panel={
        <ProfilePanelContent
          profile={profile}
          currentUserId={currentUserId}
          isOwnProfile={isOwnProfile}
          activeTab={panelTab}
          onTabChange={setPanelTab}
          onFollowChange={refetchFollowState}
          onProfileUpdated={(updated) => {
            setProfile({ ...profile, ...updated });
            // Navigate to new username if changed
            if (updated.username !== profile.username) {
              navigate(`/u/${updated.username}`, { replace: true });
            }
          }}
          onSignOut={handleSignOut}
          onClose={() => setPanelOpen(false)}
        />
      }
    >
      <div className="relative">
        {/* Username + avatar - scrollable on mobile, fixed center on desktop */}
        <div className="flex items-center justify-center py-16 md:py-0 md:pointer-events-none md:fixed md:inset-0 z-10">
          <button 
            className="group flex items-center gap-4 md:pointer-events-auto cursor-pointer"
            onClick={() => openPanel(isOwnProfile ? "edit" : "followers")}
          >
            <Avatar className="w-16 h-16 shadow-lg">
              {profile.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className={`text-2xl text-white ${getAvatarColor(profile.id)}`}>
                {profile.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h1 className="text-4xl md:text-6xl font-bold text-foreground/80 drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)] group-hover:underline underline-offset-8 decoration-2">
              {profile.username}
            </h1>
          </button>
        </div>

        {/* Unified grid of albums and lists */}
        {gridItems.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            No activity yet
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
            {gridItems.map((item) => {
              if (item.type === "album") {
                const status = item.data;
                return (
                  <AlbumCard
                    key={status.id}
                    id={status.album.id}
                    title={status.album.album_title}
                    artistName={status.album.artist_name}
                    year={status.album.year}
                    coverUrl={status.album.artwork_url || undefined}
                    onClick={() => openAlbum({
                      id: status.album.id,
                      album_title: status.album.album_title,
                      artist_name: status.album.artist_name,
                      year: status.album.year,
                      artwork_url: status.album.artwork_url ?? undefined,
                      apple_music_id: status.album.apple_music_id || status.album.id,
                      slug: status.album.slug || status.album.id,
                    })}
                  />
                );
              }

              if (item.type === "list") {
                const list = item.data;
                return (
                  <ListCard
                    key={list.id}
                    id={list.id}
                    title={list.title}
                    artworkUrl={list.artwork_url}
                    artworkStack={list.artwork_stack}
                    albumCount={list.album_count}
                    href={`/list/${list.id}`}
                    onClick={() => navigate(`/list/${list.id}`)}
                  />
                );
              }

              return null;
            })}
          </div>
        )}

        {/* Create List Dialog */}
        {isOwnProfile && (
          <CreateListDialog 
            userId={profile.id} 
            onListCreated={() => {
              reloadLists();
              setCreateListOpen(false);
            }}
            open={createListOpen}
            onOpenChange={setCreateListOpen}
          />
        )}
      </div>
    </RightPanelLayout>
  );
};

export default Profile;
