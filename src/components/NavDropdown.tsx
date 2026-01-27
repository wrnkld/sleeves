import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { UserPen, LogOut, Disc3, Heart, ListMusic } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProfileActions } from "@/contexts/ProfileActionsContext";

interface NavDropdownProps {
  type: "feed" | "profile";
  username?: string;
}

const feedItems = [
  { label: "Currents", tab: "currents", icon: Disc3 },
  { label: "Favorites", tab: "favorites", icon: Heart },
  { label: "Lists", tab: "lists", icon: ListMusic },
];

const profileItems = [
  { label: "Currents", tab: "current", icon: Disc3 },
  { label: "Favorites", tab: "favorites", icon: Heart },
  { label: "Lists", tab: "lists", icon: ListMusic },
];

export const NavDropdown = ({ type, username }: NavDropdownProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const profileActions = useProfileActions();

  const isFeedActive = location.pathname === "/feed";
  const isProfileActive = location.pathname.startsWith("/u/");

  const isActive = type === "feed" ? isFeedActive : isProfileActive;

  const handleFeedItemClick = (tab: string) => {
    navigate(`/feed?tab=${tab}`);
  };

  const handleProfileItemClick = (tab: string) => {
    if (username) {
      navigate(`/u/${username}?tab=${tab}`);
    }
  };

  if (type === "feed") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap rounded-full px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-all focus:outline-none",
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Feed
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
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
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Profile dropdown
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "inline-flex items-center justify-center whitespace-nowrap rounded-full px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-all focus:outline-none",
            isActive
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Profile
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40">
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
            <DropdownMenuSeparator />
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
