import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface NavHeaderProps {
  username: string;
  avatarUrl: string;
  userEmail?: string;
}

/**
 * Unified single-line navigation header.
 * 
 * Layout:
 * - Left: Feed/Profile tabs
 * - Center: Search input
 * - Right: Context-aware content tabs (Feed: Currents/Favorites/Lists/People, Profile: Currents/Favorites/Lists)
 */
const NavHeader = ({ username }: NavHeaderProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isFeedPage = location.pathname === "/feed";
  const isProfilePage = location.pathname.startsWith("/u/");
  const isOwnProfile = isProfilePage && location.pathname === `/u/${username}`;

  // Get current tab from URL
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

  const handleNavChange = (value: string) => {
    if (value === "feed") {
      navigate("/feed");
    } else if (value === "profile") {
      navigate(`/u/${username}`);
    }
  };

  // Determine active nav value
  const activeNav = isFeedPage ? "feed" : isOwnProfile ? "profile" : "";

  // Feed tabs (no people)
  const feedTabs = ["currents", "favorites", "lists"];
  // Profile tabs  
  const profileTabs = ["currents", "favorites", "lists"];

  const activeTabs = isFeedPage ? feedTabs : isProfilePage ? profileTabs : [];

  return (
    <header className="sticky top-0 z-50 pt-3 px-4 pointer-events-none">
      <div className="w-full pointer-events-auto">
        <div className="relative flex items-center justify-between">
          {/* Left: Feed/Profile nav tabs */}
          <Tabs value={activeNav} onValueChange={handleNavChange}>
            <TabsList className="h-8 bg-background/80 backdrop-blur-2xl border border-border shadow-sm">
              <TabsTrigger value="feed" className="text-xs px-3">Feed</TabsTrigger>
              <TabsTrigger value="profile" className="text-xs px-3">Profile</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Center: Search - absolutely positioned for true centering */}
          <form onSubmit={handleSearch} className="absolute left-1/2 -translate-x-1/2">
            <div id="onboarding-search" className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                enterKeyHint="search"
                className="bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm pl-8 pr-4 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 text-base md:text-sm w-40"
              />
            </div>
          </form>

          {/* Right: Content tabs */}
          {activeTabs.length > 0 ? (
            <Tabs value={currentTab} onValueChange={handleTabChange}>
              <TabsList className="h-8 bg-background/80 backdrop-blur-2xl border border-border shadow-sm">
                {activeTabs.map((tab) => (
                  <TabsTrigger key={tab} value={tab} className="text-xs px-3 capitalize">
                    {tab}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          ) : (
            <div className="w-[180px]" /> 
          )}
        </div>
      </div>
    </header>
  );
};

export default NavHeader;
