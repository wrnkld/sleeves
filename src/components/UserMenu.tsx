import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getAvatarColor } from "@/lib/avatar-utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, User, SlidersHorizontal } from "lucide-react";
import EditProfileDialog from "@/components/EditProfileDialog";
import { toast } from "sonner";

interface UserMenuProps {
  username: string;
  avatarUrl?: string;
  email?: string;
  userId?: string;
}

interface FullProfile {
  id: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  first_name?: string | null;
  last_name?: string | null;
}

const UserMenu = ({ username, avatarUrl, email, userId }: UserMenuProps) => {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const initial = username?.[0]?.toUpperCase() || email?.[0]?.toUpperCase() || "U";

  const [editOpen, setEditOpen] = useState(false);
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSignOut = async () => {
    localStorage.removeItem("sleeves-onboarding-complete");
    await supabase.auth.signOut();
    navigate("/");
  };

  const openEditProfile = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("profiles")
      .select("id, username, bio, avatar_url, first_name, last_name")
      .eq("id", userId)
      .single();
    if (data) {
      setProfile(data as FullProfile);
      setEditOpen(true);
    }
  };

  const handleDeleteAccount = async () => {
    if (!userId) return;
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

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="focus:outline-none hover:opacity-80 transition-opacity rounded-full">
          <Avatar className="w-8 h-8">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={username} />}
            <AvatarFallback className={`text-xs text-white ${getAvatarColor(userId || username || email || "user")}`}>
              {initial}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => navigate(`/u/${username}`)}>
            <User className="w-4 h-4 mr-2" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={openEditProfile}>
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            Edit profile
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSignOut}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {profile && userId && (
        <EditProfileDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          profile={profile}
          currentUserId={userId}
          onProfileUpdated={(updated) => { setProfile(updated); refreshProfile(); }}
          onDeleteAccount={handleDeleteAccount}
          isDeleting={isDeleting}
        />
      )}
    </>
  );
};

export default UserMenu;
