import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search, Headphones, Heart, List, Disc3, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useNavHeader } from "@/contexts/NavHeaderContext";

interface NavHeaderProps {
  username: string;
  avatarUrl: string;
  userEmail?: string;
  currentUserId?: string;
}

const NavHeader = ({ username, avatarUrl, currentUserId }: NavHeaderProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { pageTitle, isOwnContent } = useNavHeader();

  const isFeedPage = location.pathname === "/feed";
  const isProfilePage = location.pathname.startsWith("/u/");
  const isOwnProfile = isProfilePage && location.pathname === `/u/${username}`;
  const isSearchPage = location.pathname === "/search";
  const searchQuery = searchParams.get("q") || "";

  const currentTab = searchParams.get("tab") || "currents";

  // Determine if avatar should be in "own content" position
  const isInOwnContentMode = isOwnProfile || isOwnContent;

  // Focus input when search opens
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
      setIsSearchOpen(false);
      setSearchTerm("");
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

  // Dynamic centered title - context pageTitle takes priority
  const getCenteredTitle = () => {
    if (pageTitle) return pageTitle;
    if (isSearchPage && searchQuery) return `results for "${searchQuery}"`;
    if (isProfilePage) {
      const profileUsername = location.pathname.split("/u/")[1]?.split("?")[0];
      const tabLabels: Record<string, string> = {
        currents: "Currents",
        favorites: "Favorites",
        lists: "Lists",
      };
      return `${profileUsername}'s ${tabLabels[currentTab] || "Currents"}`;
    }
    if (isFeedPage) {
      const tabLabels: Record<string, string> = {
        currents: "Currents",
        favorites: "Favorites",
        lists: "Lists",
      };
      return tabLabels[currentTab] || "Currents";
    }
    return null;
  };

  const centeredTitle = getCenteredTitle();

  // Avatar slides from position 4 (end) to position 1 (after Feed)
  const avatarTranslateX = isInOwnContentMode ? 0 : 96;
  const iconsTranslateX = isInOwnContentMode ? 32 : 0;

  return (
    <header className="sticky top-0 z-50 pt-3 pointer-events-none">
      <div className="max-w-7xl mx-auto px-4 pointer-events-auto">
        <div className="flex items-center justify-between">
          {/* Left: Navigation tray + Search */}
          <div className="flex items-center gap-2">
            {/* Navigation tray */}
            <div className="inline-flex h-10 items-center rounded-full bg-muted p-1 relative">
              {/* Feed icon */}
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

              {/* Avatar - slides between positions */}
              <button
                onClick={() => handleNavChange("profile")}
                className={cn(
                  "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-500 ease-in-out z-20 absolute left-9",
                  isInOwnContentMode 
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

              {/* Content tabs */}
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

              {/* Spacer for avatar end position */}
              <div className="w-8 h-8" aria-hidden="true" />
            </div>

            {/* Expandable Search */}
            <div className="relative">
              {isSearchOpen ? (
                <form onSubmit={handleSearch} className="flex items-center">
                  <div className="relative animate-scale-in">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      ref={searchInputRef}
                      type="search"
                      placeholder="Search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onBlur={() => {
                        if (!searchTerm) setIsSearchOpen(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setIsSearchOpen(false);
                          setSearchTerm("");
                        }
                      }}
                      enterKeyHint="search"
                      className="bg-muted rounded-full pl-9 pr-9 focus-visible:ring-0 focus-visible:ring-offset-0 h-10 text-sm w-44"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchTerm("");
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setIsSearchOpen(true)}
                  className="inline-flex items-center justify-center rounded-full w-10 h-10 bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Search"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Center: Dynamic title */}
          {centeredTitle && (
            <h1 className="absolute left-1/2 -translate-x-1/2 text-sm font-medium text-foreground truncate max-w-[40%]">
              {centeredTitle}
            </h1>
          )}

          {/* Right: Reserved for actions */}
          <div className="w-10 h-10" aria-hidden="true" />
        </div>
      </div>
    </header>
  );
};

export default NavHeader;
