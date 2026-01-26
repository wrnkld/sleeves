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

/**
 * Streamlined navigation header with sliding avatar.
 * 
 * The avatar physically slides position:
 * - Feed: [Logo*] [Avatar] [gap] [Headphones] [Heart] [List]
 * - Profile: [Logo] [Headphones] [Heart] [List] [Avatar*]
 */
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

  // Avatar slides: when on profile, it moves right by 3 icon widths (96px)
  // When on feed, it stays in position 1 (right after logo)
  const avatarSlideDistance = isOwnProfile ? 96 : 0; // 3 icons × 32px each

  return (
    <header className="sticky top-0 z-50 pt-3 pointer-events-none">
      <div className="max-w-7xl mx-auto px-4 pointer-events-auto">
        <div className="relative flex items-center">
          {/* Left: Unified navigation tray */}
          <div className="inline-flex h-10 items-center rounded-full bg-muted p-1 relative">
            {/* Logo - Feed (position 0) */}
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
                "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-500 ease-in-out z-20",
                isOwnProfile 
                  ? "bg-background shadow-sm" 
                  : "opacity-80 hover:opacity-100"
              )}
              style={{ transform: `translateX(${avatarSlideDistance}px)` }}
              title="Profile"
            >
              <Avatar className="h-6 w-6">
                <AvatarImage src={avatarUrl} alt={username} />
                <AvatarFallback className="text-xs">
                  {username?.charAt(0)?.toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
            </button>

            {/* Content tabs - always in positions 2, 3, 4 but visually 1, 2, 3 when avatar slides */}
            {contentTabs.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              // When avatar is in position 1 (feed mode), icons shift left by avatar width
              const iconOffset = isOwnProfile ? 0 : -32;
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
                  style={{ transform: `translateX(${iconOffset}px)` }}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>

          {/* Center: Search */}
          <form onSubmit={handleSearch} className="absolute left-1/2 -translate-x-1/2">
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
