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
}

/**
 * Unified navigation header - single sleek pill container.
 * 
 * [Disc Logo] [Avatar] | [Search input_______________]
 * 
 * Logo and Avatar act like tabs:
 * - Logo selected on /feed
 * - Avatar selected on own profile (/u/{username})
 * - Neither selected elsewhere (other profiles, artists, lists, search)
 */
const NavHeader = ({
  username,
  avatarUrl,
  userInitial,
  searchTerm,
  onSearchChange,
  onSearchSubmit,
}: NavHeaderProps) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const location = useLocation();

  // Determine which "tab" is active
  const isOnFeed = location.pathname === "/feed";
  const isOnOwnProfile = username && location.pathname === `/u/${username}`;

  return (
    <header className="sticky top-0 z-50 pt-3">
      <div className="mx-auto w-fit px-4">
        <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
          {/* Mobile: show X to close search */}
          {mobileSearchOpen ? (
            <button
              onClick={() => setMobileSearchOpen(false)}
              className="flex items-center justify-center w-6 h-6 rounded-full hover:bg-accent transition-colors md:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <>
              {/* Feed "tab" - Disc logo */}
              <Link
                to="/feed"
                className={cn(
                  "flex items-center justify-center w-6 h-6 rounded-full transition-colors",
                  isOnFeed
                    ? "bg-foreground text-background"
                    : "hover:bg-accent"
                )}
              >
                <Disc3 className="w-4 h-4" strokeWidth={1.5} />
              </Link>

              {/* Profile "tab" - Avatar */}
              <Link
                to={username ? `/u/${username}` : "/feed"}
                className={cn(
                  "flex items-center justify-center rounded-full transition-all",
                  isOnOwnProfile
                    ? "ring-2 ring-foreground ring-offset-1 ring-offset-background"
                    : "hover:opacity-80"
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
              // Mobile expanded search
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

                {/* Mobile: search icon that expands */}
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen(true)}
                  className="flex items-center justify-center w-6 h-6 rounded-full hover:bg-accent transition-colors md:hidden"
                >
                  <Search className="w-4 h-4" />
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </header>
  );
};

export default NavHeader;
