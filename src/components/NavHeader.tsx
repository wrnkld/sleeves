import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Disc3, Search, X, MoreHorizontal } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface NavHeaderProps {
  username: string;
  avatarUrl: string;
  userInitial: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  /** Page title to show in center (replaces search on detail pages) */
  pageTitle?: string;
  /** Actions to show on the right (e.g., Follow button, Edit button) */
  actions?: React.ReactNode;
}

/**
 * Unified navigation header with segmented layout.
 * 
 * Desktop: [Logo] [Profile] ─── [Search or Title] ─── [Actions]
 * Mobile: [Logo] ─── [Title or Search Icon] ─── [Profile] [⋯ Actions]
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

  const showSearch = !pageTitle;

  return (
    <header className="sticky top-0 z-50 pt-3">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex items-center justify-between h-10">
          {/* LEFT: Nav segment */}
          <div className="flex items-center gap-1">
            {/* Mobile: just logo when search is open */}
            {mobileSearchOpen ? (
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileSearchOpen(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            ) : (
              <>
                <Link
                  to="/feed"
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full transition-colors",
                    "hover:bg-accent"
                  )}
                >
                  <Disc3 className="w-5 h-5" strokeWidth={1.5} />
                </Link>

                {/* Profile avatar - hidden on mobile when space is tight */}
                <Link
                  to={username ? `/u/${username}` : "/feed"}
                  className={cn(
                    "hidden md:flex items-center justify-center w-8 h-8 rounded-full transition-opacity",
                    "hover:opacity-80"
                  )}
                >
                  <Avatar className="w-6 h-6">
                    {avatarUrl && <AvatarImage src={avatarUrl} />}
                    <AvatarFallback className="text-xs">{userInitial}</AvatarFallback>
                  </Avatar>
                </Link>
              </>
            )}
          </div>

          {/* CENTER: Search or Title */}
          <div className="flex-1 flex justify-center px-4">
            {mobileSearchOpen ? (
              // Mobile expanded search
              <form onSubmit={onSearchSubmit} className="w-full max-w-xs">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search"
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    enterKeyHint="search"
                    autoFocus
                    className="pl-9 pr-3 h-8 text-sm rounded-full bg-muted/50 border-0 focus-visible:ring-1"
                  />
                </div>
              </form>
            ) : showSearch ? (
              <>
                {/* Desktop search */}
                <form onSubmit={onSearchSubmit} className="hidden md:block">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search"
                      value={searchTerm}
                      onChange={(e) => onSearchChange(e.target.value)}
                      enterKeyHint="search"
                      className="pl-9 pr-3 h-8 text-sm w-48 rounded-full bg-muted/50 border-0 focus-visible:ring-1"
                    />
                  </div>
                </form>

                {/* Mobile search icon */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setMobileSearchOpen(true)}
                >
                  <Search className="w-5 h-5" />
                </Button>
              </>
            ) : (
              // Page title
              <h1 className="text-sm font-medium truncate max-w-[200px] md:max-w-none">
                {pageTitle}
              </h1>
            )}
          </div>

          {/* RIGHT: Actions segment */}
          <div className="flex items-center gap-1">
            {/* Desktop: show actions inline */}
            <div className="hidden md:flex items-center gap-2">
              {actions}
            </div>

            {/* Mobile: profile avatar (always visible) */}
            <Link
              to={username ? `/u/${username}` : "/feed"}
              className={cn(
                "md:hidden flex items-center justify-center w-8 h-8 rounded-full transition-opacity",
                "hover:opacity-80",
                mobileSearchOpen && "hidden"
              )}
            >
              <Avatar className="w-6 h-6">
                {avatarUrl && <AvatarImage src={avatarUrl} />}
                <AvatarFallback className="text-xs">{userInitial}</AvatarFallback>
              </Avatar>
            </Link>

            {/* Mobile: actions in dropdown */}
            {actions && !mobileSearchOpen && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden">
                    <MoreHorizontal className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-background border">
                  <div className="p-2 flex flex-col gap-2">
                    {actions}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default NavHeader;
