import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { UserPen, LogOut, Headphones, Heart, ListMusic } from "lucide-react";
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
      <DropdownMenuContent align="start" className="w-80 p-0">
        <div className="flex">
          {/* Feed side */}
          <div className="flex-1 border-r border-border p-2">
            <DropdownMenuLabel className="text-xs text-muted-foreground font-normal px-2 py-1">
              Feed
            </DropdownMenuLabel>
            {feedItems.map((item) => (
              <DropdownMenuItem
                key={item.tab}
                onClick={() => handleFeedItemClick(item.tab)}
                className="cursor-pointer"
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
              </DropdownMenuItem>
            ))}
          </div>

          {/* Profile side */}
          <div className="flex-1 p-2">
            <DropdownMenuLabel className="text-xs text-muted-foreground font-normal px-2 py-1">
              Profile
            </DropdownMenuLabel>
            {profileItems.map((item) => (
              <DropdownMenuItem
                key={item.tab}
                onClick={() => handleProfileItemClick(item.tab)}
                className="cursor-pointer"
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
              </DropdownMenuItem>
            ))}
            
            {profileActions.isOwnProfile && (
              <>
                <DropdownMenuSeparator className="my-1" />
                <DropdownMenuItem
                  onClick={profileActions.onEditProfile}
                  className="cursor-pointer"
                >
                  <UserPen className="mr-2 h-4 w-4" />
                  Edit profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={profileActions.onSignOut}
                  className="cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </>
            )}
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
