import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Moon, Sun } from "lucide-react";
import { toast } from "sonner";

interface UserMenuProps {
  username: string;
  avatarUrl?: string;
  email?: string;
}

const UserMenu = ({ username, avatarUrl, email }: UserMenuProps) => {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate("/");
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="focus:outline-none hover:opacity-80 transition-opacity">
          <Avatar className="w-8 h-8">
            {avatarUrl && <AvatarImage src={avatarUrl} />}
            <AvatarFallback className="text-xs">
              {username?.[0]?.toUpperCase() || email?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          Profile
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to={`/u/${username}?tab=currents`} className="cursor-pointer">
            Currents
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/u/${username}?tab=favorites`} className="cursor-pointer">
            Favorites
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/u/${username}?tab=lists`} className="cursor-pointer">
            Lists
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/u/${username}?tab=followers`} className="cursor-pointer">
            Followers
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/u/${username}?tab=following`} className="cursor-pointer">
            Following
          </Link>
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          Settings
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link to={`/u/${username}?edit=true`} className="cursor-pointer">
            Edit profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
          {theme === "dark" ? (
            <>
              <Sun className="w-4 h-4 mr-2" />
              Light mode
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 mr-2" />
              Dark mode
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer">
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserMenu;
