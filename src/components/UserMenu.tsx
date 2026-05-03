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
import { LogOut, User } from "lucide-react";

interface UserMenuProps {
  username: string;
  avatarUrl?: string;
  email?: string;
  userId?: string;
}

const UserMenu = ({ username, avatarUrl, email, userId }: UserMenuProps) => {
  const navigate = useNavigate();
  const initial = username?.[0]?.toUpperCase() || email?.[0]?.toUpperCase() || "U";

  const handleSignOut = async () => {
    localStorage.removeItem("sleeves-onboarding-complete");
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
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
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>
          <LogOut className="w-4 h-4 mr-2" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserMenu;
