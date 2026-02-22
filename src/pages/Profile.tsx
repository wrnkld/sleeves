import { GRID_CLASSES } from "@/lib/grid-classes";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchListDetails } from "@/lib/list-utils";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AlbumGrid from "@/components/AlbumGrid";
import ListTile from "@/components/ListTile";
import CreateListDialog from "@/components/CreateListDialog";
import { ReviewDetailSheet } from "@/components/ReviewDetailSheet";
import { FollowersModal } from "@/components/FollowersModal";
import ProfileHeader from "@/components/ProfileHeader";
import EditProfileDialog from "@/components/EditProfileDialog";
import EditReviewDialog from "@/components/EditReviewDialog";
import FullScreenLoader from "@/components/FullScreenLoader";
import { useStableLoading } from "@/hooks/useStableLoading";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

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
  slug?: string;
  title: string;
  created_at: string;
  artwork_url?: string | null;
  album_count?: number;
  profiles?: { username: string };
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

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [favorites, setFavorites] = useState<Album[]>([]);
  const [current, setCurrent] = useState<Album[]>([]);
  const [lists, setLists] = useState<List[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const { userId: currentUserId } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [reviewDetailOpen, setReviewDetailOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [followersModalType, setFollowersModalType] = useState<"followers" | "following">("followers");
  const [editReviewOpen, setEditReviewOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const showLoader = useStableLoading(loading);

  // Lazy tab loading
  const [loadedTabs, setLoadedTabs] = useState<Set<string>>(new Set());
  const [tabLoading, setTabLoading] = useState(true);
  const activeTab = searchParams.get("tab") || "currents";

  useDocumentTitle(profile ? `@${profile.username}` : null);

  const loadTabData = useCallback(async (tab: string, profileId: string) => {
    if (tab === "currents") {
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileId)
        .eq("type", "current")
        .gte("created_at", twoWeeksAgo)
        .order("created_at", { ascending: false });
      if (!error && data) {
        const albums = (data as unknown as { albums: Album | null }[])
          .map((s) => s.albums)
          .filter((a): a is Album => a != null);
        setCurrent(albums);
      }
    } else if (tab === "favorites") {
      const { data, error } = await supabase
        .from("statuses")
        .select("albums(*)")
        .eq("user_id", profileId)
        .eq("type", "favorite")
        .order("created_at", { ascending: false });
      if (!error && data) {
        const albums = (data as unknown as { albums: Album | null }[])
          .map((s) => s.albums)
          .filter((a): a is Album => a != null);
        setFavorites(albums);
      }
    } else if (tab === "lists") {
      const { data: listsData } = await supabase
        .from("lists")
        .select("*, profiles(username)")
        .eq("user_id", profileId)
        .order("created_at", { ascending: false });
      if (listsData) {
        const listIds = listsData.map((list) => list.id);
        const detailsMap = await fetchListDetails(listIds);
        setLists(listsData.map((list) => {
          const details = detailsMap.get(list.id);
          return { ...list, artwork_url: details?.artwork_url || null, album_count: details?.album_count || 0, profiles: list.profiles };
        }));
      }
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

      const initialTab = new URLSearchParams(window.location.search).get("tab") || "currents";

      const [{ count: followers }, { count: following }] = await Promise.all([
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("following", profileData.id),
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower", profileData.id),
        loadTabData(initialTab, profileData.id),
      ]);

      setFollowerCount(followers || 0);
      setFollowingCount(following || 0);
      setLoadedTabs(new Set([initialTab]));
      setTabLoading(false);

      if (currentUserId && currentUserId !== profileData.id) {
        const { data: followData } = await supabase
          .from("follows")
          .select("*")
          .eq("follower", currentUserId)
          .eq("following", profileData.id)
          .maybeSingle();
        setIsFollowing(!!followData);
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  }, [username, loadTabData]);

  useEffect(() => {
    setFollowerCount(0);
    setFollowingCount(0);
    setProfile(null);
    setLoadedTabs(new Set());
    setLoading(true);
    loadProfile();
  }, [username, loadProfile]);

  useEffect(() => {
    if (!profile?.id || loadedTabs.has(activeTab) || loading) return;
    setTabLoading(true);
    loadTabData(activeTab, profile.id).then(() => {
      setLoadedTabs(prev => new Set(prev).add(activeTab));
      setTabLoading(false);
    });
  }, [activeTab, profile?.id, loadedTabs, loading, loadTabData]);

  const reloadLists = useCallback(async () => {
    if (!profile?.id) return;
    const { data: listsData } = await supabase
      .from("lists")
      .select("*, profiles(username)")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false });

    if (listsData) {
      const listIds = listsData.map((list) => list.id);
      const detailsMap = await fetchListDetails(listIds);
      setLists(listsData.map((list) => {
        const details = detailsMap.get(list.id);
        return { ...list, artwork_url: details?.artwork_url || null, album_count: details?.album_count || 0, profiles: list.profiles };
      }));
    }
  }, [profile?.id]);

  const refetchFollowState = useCallback(async () => {
    if (!profile?.id) return;
    const [{ count: followers }, { count: following }] = await Promise.all([
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("following", profile.id),
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower", profile.id),
    ]);
    setFollowerCount(followers || 0);
    setFollowingCount(following || 0);
    if (currentUserId && currentUserId !== profile.id) {
      const { data: followData } = await supabase
        .from("follows")
        .select("*")
        .eq("follower", currentUserId)
        .eq("following", profile.id)
        .maybeSingle();
      setIsFollowing(!!followData);
    }
  }, [profile?.id, currentUserId]);

  // Real-time subscription for follower/following counts and lists
  useEffect(() => {
    if (!profile?.id) return;
    const channel = supabase
      .channel(`profile-realtime-${profile.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follows', filter: `following=eq.${profile.id}` }, async () => {
        const { count } = await supabase.from("follows").select("*", { count: "exact", head: true }).eq("following", profile.id);
        setFollowerCount(count || 0);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follows', filter: `follower=eq.${profile.id}` }, async () => {
        const { count } = await supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower", profile.id);
        setFollowingCount(count || 0);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lists', filter: `user_id=eq.${profile.id}` }, () => reloadLists())
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'lists', filter: `user_id=eq.${profile.id}` }, () => reloadLists())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile?.id, reloadLists]);

  const handleSignOut = async () => {
    localStorage.removeItem("sleeves-onboarding-complete");
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleDeleteAccount = async () => {
    if (!currentUserId || currentUserId !== profile?.id) return;
    setIsDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("No session");
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-user`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete account');
      }
      localStorage.removeItem("sleeves-onboarding-complete");
      await supabase.auth.signOut();
      toast.success("Account deleted");
      navigate("/");
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete account");
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return showLoader ? <FullScreenLoader /> : <div className="py-4" aria-busy="true" />;
  }

  if (!profile) {
    return <div className="py-8 text-center text-muted-foreground">Profile not found</div>;
  }

  return (
    <Tabs value={searchParams.get("tab") || "currents"} onValueChange={(value) => setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set("tab", value);
      return next;
    })}>
      <div className="py-4 md:py-6">
        <ProfileHeader
          profile={profile}
          currentUserId={currentUserId}
          followerCount={followerCount}
          followingCount={followingCount}
          isFollowing={isFollowing}
          onEditProfile={() => setEditSheetOpen(true)}
          onSignOut={handleSignOut}
          onFollowersClick={() => { setFollowersModalType("followers"); setFollowersModalOpen(true); }}
          onFollowingClick={() => { setFollowersModalType("following"); setFollowersModalOpen(true); }}
          onFollowChange={refetchFollowState}
        />

        <TabsContent value="favorites" className="mt-6">
          {tabLoading && activeTab === "favorites" ? (
            <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : (
            <AlbumGrid albums={favorites} emptyMessage="No favorites yet" />
          )}
        </TabsContent>
        <TabsContent value="currents" className="mt-6">
          {tabLoading && activeTab === "currents" ? (
            <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : (
            <AlbumGrid albums={current} emptyMessage="No currents yet" />
          )}
        </TabsContent>
        <TabsContent value="lists" className="mt-6">
          {tabLoading && activeTab === "lists" ? (
            <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : lists.length === 0 ? (
            <div className="text-center py-8"><p className="text-muted-foreground">No lists yet</p></div>
          ) : (
            <div className={GRID_CLASSES}>
              {lists.map((list, index) => (
                <div key={list.id} className="opacity-0 animate-fade-in-up" style={{ animationDelay: `${index * 50}ms` }}>
                  <ListTile id={list.id} slug={list.slug} title={list.title} artworkUrl={list.artwork_url} albumCount={list.album_count} />
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Dialogs */}
        {currentUserId === profile.id && (
          <CreateListDialog
            userId={profile.id}
            onListCreated={() => { loadProfile(); setCreateListOpen(false); }}
            open={createListOpen}
            onOpenChange={setCreateListOpen}
          />
        )}

        {editingReview && (
          <EditReviewDialog
            open={editReviewOpen}
            onOpenChange={setEditReviewOpen}
            review={editingReview}
            currentUserId={currentUserId!}
            onReviewUpdated={loadProfile}
          />
        )}

        {selectedReview && (
          <ReviewDetailSheet
            open={reviewDetailOpen}
            onOpenChange={setReviewDetailOpen}
            review={selectedReview}
            album={selectedReview.albums}
            user={{ id: profile.id, username: profile.username, avatar_url: profile.avatar_url }}
          />
        )}

        {currentUserId === profile.id && (
          <EditProfileDialog
            open={editSheetOpen}
            onOpenChange={setEditSheetOpen}
            profile={profile}
            currentUserId={currentUserId}
            onProfileUpdated={(updated) => setProfile(updated)}
            onDeleteAccount={handleDeleteAccount}
            isDeleting={isDeleting}
          />
        )}

        <FollowersModal
          open={followersModalOpen}
          onOpenChange={setFollowersModalOpen}
          profileUserId={profile.id}
          type={followersModalType}
          currentUserId={currentUserId}
          onFollowChange={refetchFollowState}
        />
      </div>
    </Tabs>
  );
};

export default Profile;
