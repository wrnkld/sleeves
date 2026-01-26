import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Search, Disc3 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface NavHeaderProps {
  username: string;
  avatarUrl: string;
  userEmail?: string;
}

/**
 * Unified single-line navigation header.
 * 
 * Layout:
 * - Left: Logo, Avatar, Feed/Profile tabs
 * - Center: Search input
 * - Right: Context-aware content tabs (Feed: Currents/Favorites/Lists/People, Profile: Currents/Favorites/Lists)
 */
const NavHeader = ({ username, avatarUrl, userEmail }: NavHeaderProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isFeedPage = location.pathname === "/feed";
  const isProfilePage = location.pathname.startsWith("/u/");
  const isOwnProfile = isProfilePage && location.pathname === `/u/${username}`;

  // Get current tab from URL
  const currentTab = searchParams.get("tab") || (isFeedPage ? "currents" : isProfilePage ? "currents" : "");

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

  const handleNavClick = (path: string) => {
    // Navigate and reset tab to default
    navigate(path);
  };

  // Feed tabs
  const feedTabs = [
    { value: "currents", label: "Currents" },
    { value: "favorites", label: "Favorites" },
    { value: "lists", label: "Lists" },
    { value: "people", label: "People" },
  ];

  // Profile tabs
  const profileTabs = [
    { value: "currents", label: "Currents" },
    { value: "favorites", label: "Favorites" },
    { value: "lists", label: "Lists" },
  ];

  const activeTabs = isFeedPage ? feedTabs : isProfilePage ? profileTabs : [];

  return (
    <header className="sticky top-0 z-50 pt-3 pointer-events-none">
      <div className="mx-auto w-fit px-4 pointer-events-auto">
        <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
          {/* Left section: Logo, Avatar, Feed/Profile tabs */}
          <div className="flex items-center gap-2">
            <Link
              id="onboarding-logo"
              to="/feed"
              className="hover:opacity-80 transition-opacity flex-shrink-0"
            >
              <Disc3 className="w-6 h-6" strokeWidth={1.5} />
            </Link>

            <Link
              id="onboarding-avatar"
              to={username ? `/u/${username}` : "/feed"}
              className="hover:opacity-80 transition-opacity flex-shrink-0"
            >
              <Avatar className="w-6 h-6">
                {avatarUrl && <AvatarImage src={avatarUrl} />}
                <AvatarFallback className="text-xs">
                  {username?.[0]?.toUpperCase() || userEmail?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>

            {/* Feed/Profile nav tabs */}
            <div className="flex items-center gap-0.5 ml-1">
              <button
                onClick={() => handleNavClick("/feed")}
                className={cn(
                  "px-2 py-1 text-xs font-medium rounded-full transition-colors",
                  isFeedPage
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Feed
              </button>
              <button
                onClick={() => handleNavClick(`/u/${username}`)}
                className={cn(
                  "px-2 py-1 text-xs font-medium rounded-full transition-colors",
                  isOwnProfile
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Profile
              </button>
            </div>
          </div>

          {/* Center: Search */}
          <form onSubmit={handleSearch} className="flex-shrink-0">
            <div id="onboarding-search" className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                enterKeyHint="search"
                className="bg-transparent border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-7 text-base md:text-sm w-32 md:w-40"
              />
            </div>
          </form>

          {/* Right section: Content tabs (context-aware) */}
          {activeTabs.length > 0 && (
            <div className="flex items-center gap-0.5">
              {activeTabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => handleTabChange(tab.value)}
                  className={cn(
                    "px-2 py-1 text-xs font-medium rounded-full transition-colors",
                    currentTab === tab.value
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default NavHeader;
