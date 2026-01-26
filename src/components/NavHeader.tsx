import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search, Headphones, Heart, List, Disc3 } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface NavHeaderProps {
  username: string;
  avatarUrl: string;
  userEmail?: string;
}

const NavHeader = ({ username, avatarUrl }: NavHeaderProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isFeedPage = location.pathname === "/feed";
  const isProfilePage = location.pathname.startsWith("/u/");
  const isOwnProfile = isProfilePage && location.pathname === `/u/${username}`;

  const currentTab = searchParams.get("tab") || "currents";

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleTabChange = (tab: string) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("tab", tab);
    setSearchParams(newParams);
  };

  const handleNavChange = (destination: "feed" | "profile") => {
    if (destination === "feed") {
      navigate("/feed");
    } else if (destination === "profile") {
      navigate(`/u/${username}`);
    }
  };

  const contentTabs = [
    { id: "currents", icon: Headphones, label: "Currents" },
    { id: "favorites", icon: Heart, label: "Favorites" },
    { id: "lists", icon: List, label: "Lists" },
  ];

  // Animation: Avatar slides from position 4 (end) to position 1 (after Feed)
  // When on profile: avatar at position 1 (translateX: 0), icons shift right by 32px
  // When on feed: avatar at position 4 (translateX: 96px), icons stay in place
  const avatarTranslateX = isOwnProfile ? 0 : 96; // 3 icons × 32px
  const iconsTranslateX = isOwnProfile ? 32 : 0; // shift right when avatar is in front

  return (
    <header className="sticky top-0 z-50 pt-3 pointer-events-none">
      <div className="max-w-7xl mx-auto px-4 pointer-events-auto">
        <div className="flex items-center justify-between">
          {/* Left: Navigation tray */}
          <div className="inline-flex h-10 items-center rounded-full bg-muted p-1 relative">
            {/* Feed icon - always first, position 0 */}
            <button
              onClick={() => handleNavChange("feed")}
              className={cn(
                "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-300 ease-in-out z-10",
                isFeedPage 
                  ? "bg-background text-foreground shadow-sm" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Feed"
            >
              <Disc3 className="h-4 w-4" />
            </button>

            {/* Avatar - slides between position 1 and position 4 */}
            <button
              onClick={() => handleNavChange("profile")}
              className={cn(
                "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-500 ease-in-out z-20 absolute left-9",
                isOwnProfile 
                  ? "bg-background shadow-sm" 
                  : "opacity-80 hover:opacity-100"
              )}
              style={{ transform: `translateX(${avatarTranslateX}px)` }}
              title="Profile"
            >
              <Avatar className="h-6 w-6">
                <AvatarImage src={avatarUrl} alt={username} />
                <AvatarFallback className="text-xs">
                  {username?.charAt(0)?.toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
            </button>

            {/* Content tabs - shift right when avatar is in position 1 */}
            {contentTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-500 ease-in-out z-10",
                    isActive 
                      ? "bg-background text-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  style={{ transform: `translateX(${iconsTranslateX}px)` }}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}

            {/* Spacer to maintain tray width for avatar's end position */}
            <div className="w-8 h-8" aria-hidden="true" />
          </div>

          {/* Right: Search */}
          <form onSubmit={handleSearch}>
            <div id="onboarding-search" className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                enterKeyHint="search"
                className="bg-muted rounded-full pl-9 pr-4 focus-visible:ring-0 focus-visible:ring-offset-0 h-10 text-sm w-44"
              />
            </div>
          </form>
        </div>
      </div>
    </header>
  );
};

export default NavHeader;
