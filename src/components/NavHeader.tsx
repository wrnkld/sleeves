import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface NavHeaderProps {
  username: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  /** Right-aligned actions (e.g., Follow button, Edit List button) */
  actions?: React.ReactNode;
}

/**
 * Minimal navigation header:
 * [Feed | Profile] [Search] ←─ left     [Actions] ←─ right
 */
const NavHeader = ({
  username,
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  actions,
}: NavHeaderProps) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Determine which "tab" is active
  const isOnFeed = location.pathname === "/feed";
  const isOnOwnProfile = username && location.pathname === `/u/${username}`;

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
      <div className="mx-auto max-w-2xl px-4">
        <div className="flex items-center justify-between h-12">
          {/* LEFT: Tabs + Search */}
          <div className="flex items-center gap-4">
            {mobileSearchOpen ? (
              <button
                onClick={() => setMobileSearchOpen(false)}
                className="flex items-center justify-center w-8 h-8 hover:opacity-80 transition-opacity md:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <nav className="flex items-center gap-1">
                <Link
                  to="/feed"
                  className={cn(
                    "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                    isOnFeed
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  )}
                >
                  Feed
                </Link>
                <Link
                  to={username ? `/u/${username}` : "/feed"}
                  className={cn(
                    "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                    isOnOwnProfile
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  )}
                >
                  Profile
                </Link>
              </nav>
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
                    className="bg-secondary/50 border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 text-sm w-48 rounded-md"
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
                      className="bg-secondary/50 border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 text-sm w-48 rounded-md"
                    />
                  </div>

                  {/* Mobile: search icon */}
                  <button
                    type="button"
                    onClick={() => setMobileSearchOpen(true)}
                    className="flex items-center justify-center w-8 h-8 hover:opacity-80 transition-opacity md:hidden"
                  >
                    <Search className="w-5 h-5 text-muted-foreground" />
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
      </div>
    </header>
  );
};

export default NavHeader;
