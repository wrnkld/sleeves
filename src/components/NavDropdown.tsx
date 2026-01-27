import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { UserPen, LogOut, Headphones, Heart, ListMusic, Moon, Sun } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { useProfileActions } from "@/contexts/ProfileActionsContext";

interface NavDropdownProps {
  username?: string;
}

const feedItems = [
  { label: "Currents", tab: "currents", icon: Headphones },
  { label: "Favorites", tab: "favorites", icon: Heart },
  { label: "Lists", tab: "lists", icon: ListMusic },
];

const profileItems = [
  { label: "Currents", tab: "current", icon: Headphones },
  { label: "Favorites", tab: "favorites", icon: Heart },
  { label: "Lists", tab: "lists", icon: ListMusic },
];

export const NavDropdown = ({ username }: NavDropdownProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const profileActions = useProfileActions();
  const { theme, setTheme } = useTheme();

  const isFeedActive = location.pathname === "/feed";
  const isProfileActive = location.pathname.startsWith("/u/");
  const isActive = isFeedActive || isProfileActive;

  const handleFeedItemClick = (tab: string) => {
    navigate(`/feed?tab=${tab}`);
  };

  const handleProfileItemClick = (tab: string) => {
    if (username) {
      navigate(`/u/${username}?tab=${tab}`);
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 md:px-4 py-1.5 text-xs md:text-sm font-medium transition-all focus:outline-none",
            isActive
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Menu
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="start" 
        className="w-80 p-0 overflow-hidden animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-300"
        sideOffset={8}
      >
        <div className="flex">
          {/* Feed side */}
          <div className="flex-1 border-r border-border p-2">
            <DropdownMenuLabel className="text-xs text-muted-foreground font-normal px-2 py-1 opacity-0 animate-[fade-in_0.3s_ease-out_0.1s_forwards]">
              Feed
            </DropdownMenuLabel>
            {feedItems.map((item, index) => (
              <DropdownMenuItem
                key={item.tab}
                onClick={() => handleFeedItemClick(item.tab)}
                className="cursor-pointer opacity-0 translate-x-[-8px]"
                style={{
                  animation: `fade-in 0.3s ease-out ${0.15 + index * 0.05}s forwards, slideInLeft 0.3s ease-out ${0.15 + index * 0.05}s forwards`
                }}
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
              </DropdownMenuItem>
            ))}
          </div>

          {/* Profile side */}
          <div className="flex-1 p-2">
            <DropdownMenuLabel className="text-xs text-muted-foreground font-normal px-2 py-1 opacity-0 animate-[fade-in_0.3s_ease-out_0.1s_forwards]">
              Profile
            </DropdownMenuLabel>
            {profileItems.map((item, index) => (
              <DropdownMenuItem
                key={item.tab}
                onClick={() => handleProfileItemClick(item.tab)}
                className="cursor-pointer opacity-0 translate-x-[8px]"
                style={{
                  animation: `fade-in 0.3s ease-out ${0.15 + index * 0.05}s forwards, slideInRight 0.3s ease-out ${0.15 + index * 0.05}s forwards`
                }}
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
              </DropdownMenuItem>
            ))}
            
            <DropdownMenuSeparator 
              className="my-1 opacity-0 animate-[fade-in_0.3s_ease-out_0.35s_forwards]" 
            />
            
            {/* Dark mode toggle */}
            <DropdownMenuItem
              onClick={toggleTheme}
              className="cursor-pointer opacity-0 translate-x-[8px]"
              style={{
                animation: `fade-in 0.3s ease-out 0.35s forwards, slideInRight 0.3s ease-out 0.35s forwards`
              }}
            >
              {theme === "dark" ? (
                <Sun className="mr-2 h-4 w-4" />
              ) : (
                <Moon className="mr-2 h-4 w-4" />
              )}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </DropdownMenuItem>

            {/* Edit profile */}
            <DropdownMenuItem
              onClick={profileActions.onEditProfile}
              className="cursor-pointer opacity-0 translate-x-[8px]"
              style={{
                animation: `fade-in 0.3s ease-out 0.4s forwards, slideInRight 0.3s ease-out 0.4s forwards`
              }}
            >
              <UserPen className="mr-2 h-4 w-4" />
              Edit profile
            </DropdownMenuItem>

            {/* Sign out */}
            <DropdownMenuItem
              onClick={profileActions.onSignOut}
              className="cursor-pointer opacity-0 translate-x-[8px]"
              style={{
                animation: `fade-in 0.3s ease-out 0.45s forwards, slideInRight 0.3s ease-out 0.45s forwards`
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
