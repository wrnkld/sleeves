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

  const NavButton = ({ 
    onClick, 
    isActive, 
    children, 
    title 
  }: { 
    onClick: () => void; 
    isActive: boolean; 
    children: React.ReactNode; 
    title: string;
  }) => (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-300 ease-in-out",
        isActive 
          ? "bg-background text-foreground shadow-sm" 
          : "text-muted-foreground hover:text-foreground"
      )}
      title={title}
    >
      {children}
    </button>
  );

  const AvatarButton = ({ isActive }: { isActive: boolean }) => (
    <button
      onClick={() => handleNavChange("profile")}
      className={cn(
        "inline-flex items-center justify-center rounded-full w-8 h-8 transition-all duration-300 ease-in-out",
        isActive 
          ? "bg-background shadow-sm" 
          : "opacity-80 hover:opacity-100"
      )}
      title="Profile"
    >
      <Avatar className="h-6 w-6">
        <AvatarImage src={avatarUrl} alt={username} />
        <AvatarFallback className="text-xs">
          {username?.charAt(0)?.toUpperCase() || "?"}
        </AvatarFallback>
      </Avatar>
    </button>
  );

  return (
    <header className="sticky top-0 z-50 pt-3 pointer-events-none">
      <div className="max-w-7xl mx-auto px-4 pointer-events-auto">
        <div className="relative flex items-center">
          {/* Left: Navigation tray */}
          <div className="inline-flex h-10 items-center rounded-full bg-muted p-1 gap-0">
            {/* Feed icon - always first */}
            <NavButton 
              onClick={() => handleNavChange("feed")} 
              isActive={isFeedPage}
              title="Feed"
            >
              <Disc3 className="h-4 w-4" />
            </NavButton>

            {/* AVATAR selected layout: Feed / Avatar / Icons */}
            {isOwnProfile && <AvatarButton isActive={true} />}

            {/* Content tabs - always in same order */}
            {contentTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <NavButton
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  isActive={isActive}
                  title={tab.label}
                >
                  <Icon className="h-4 w-4" />
                </NavButton>
              );
            })}

            {/* FEED selected layout: Feed / Icons / Avatar */}
            {!isOwnProfile && <AvatarButton isActive={false} />}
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
