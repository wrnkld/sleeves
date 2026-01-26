import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Disc3, Search, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface NavHeaderProps {
  username: string;
  avatarUrl: string;
  userInitial: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  /** Centered page title (e.g., artist name, list title, "Results for 'x'") */
  pageTitle?: string;
  /** Right-aligned actions (e.g., Follow button, Edit List button) */
  actions?: React.ReactNode;
}

/**
 * Unified navigation header with three segments:
 * 
 * [Nav Controls] ←─ left    [Page Title] ←─ center    [Actions] ←─ right
 */
const NavHeader = ({
  username,
  avatarUrl,
  userInitial,
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  pageTitle,
  actions,
}: NavHeaderProps) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const location = useLocation();

  // Determine which "tab" is active
  const isOnFeed = location.pathname === "/feed";
  const isOnOwnProfile = username && location.pathname === `/u/${username}`;

  return (
    <header className="sticky top-0 z-50 pt-3">
      <div className="mx-auto max-w-7xl px-4 relative">
        <div className="flex items-center justify-between h-10">
          {/* LEFT: Nav controls in a pill */}
          <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
            {mobileSearchOpen ? (
              <button
                onClick={() => setMobileSearchOpen(false)}
                className="flex items-center justify-center w-6 h-6 hover:opacity-80 transition-opacity md:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <>
                {/* Feed "tab" - Disc logo */}
                <Link
                  to="/feed"
                  className={cn(
                    "hover:opacity-80 transition-opacity flex-shrink-0",
                    isOnFeed && "opacity-100",
                    !isOnFeed && "opacity-50"
                  )}
                >
                  <Disc3 className="w-6 h-6" strokeWidth={1.5} />
                </Link>

                {/* Profile "tab" - Avatar */}
                <Link
                  to={username ? `/u/${username}` : "/feed"}
                  className={cn(
                    "hover:opacity-80 transition-opacity flex-shrink-0",
                    isOnOwnProfile && "opacity-100",
                    !isOnOwnProfile && "opacity-50"
                  )}
                >
                  <Avatar className="w-6 h-6">
                    {avatarUrl && <AvatarImage src={avatarUrl} />}
                    <AvatarFallback className="text-xs">{userInitial}</AvatarFallback>
                  </Avatar>
                </Link>
              </>
            )}

            {/* Search input */}
            <form onSubmit={onSearchSubmit} className="flex-shrink-0">
              {mobileSearchOpen ? (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search"
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    enterKeyHint="search"
                    autoFocus
                    className="bg-transparent border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-7 text-base w-48"
                  />
                </div>
              ) : (
                <>
                  {/* Desktop: always show search input */}
                  <div className="relative hidden md:block">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search"
                      value={searchTerm}
                      onChange={(e) => onSearchChange(e.target.value)}
                      enterKeyHint="search"
                      className="bg-transparent border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-7 text-base md:text-sm w-48"
                    />
                  </div>

                  {/* Mobile: search icon */}
                  <button
                    type="button"
                    onClick={() => setMobileSearchOpen(true)}
                    className="flex items-center justify-center w-6 h-6 hover:opacity-80 transition-opacity md:hidden"
                  >
                    <Search className="w-5 h-5 opacity-50" />
                  </button>
                </>
              )}
            </form>
          </div>

          {/* RIGHT: Actions */}
          <div className="flex items-center gap-2">
            {actions}
          </div>
        </div>

        {/* CENTER: Page title (positioned relative to the container, truly centered) */}
        {pageTitle && (
          <h1 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm font-medium truncate max-w-[40%] text-center pointer-events-none">
            {pageTitle}
          </h1>
        )}
      </div>
    </header>
  );
};

export default NavHeader;
