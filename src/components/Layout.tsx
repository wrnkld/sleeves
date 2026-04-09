import { useEffect, useState } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import UserMenu from "@/components/UserMenu";
import HeaderFilters from "@/components/HeaderFilters";
import { useAuth } from "@/contexts/AuthContext";


interface LayoutProps {
  children?: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const { user, isLoading, username, avatarUrl } = useAuth();
  const [searchTerm, setSearchTerm] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();

  // Clear search term when route changes
  useEffect(() => {
    setSearchTerm("");
  }, [location.pathname]);

  // Redirect to landing when not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/", { replace: true });
    }
  }, [isLoading, user, navigate]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl backdrop-saturate-150">
          <div className="flex items-center justify-between h-14 px-6 lg:px-12">
            <div className="flex items-center gap-6">
              <div className="w-6 h-6 rounded bg-muted animate-pulse" />
              <div className="flex gap-4">
                <div className="w-8 h-4 rounded bg-muted animate-pulse" />
                <div className="w-10 h-4 rounded bg-muted animate-pulse" />
                <div className="w-16 h-4 rounded bg-muted animate-pulse" />
              </div>
            </div>
            <div className="h-8 w-48 rounded-full bg-muted animate-pulse" />
            <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
          </div>
        </header>
        <main aria-hidden="true" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl backdrop-saturate-150">
        <div className="flex items-center justify-between h-[var(--header-height)] px-6 lg:px-12">
          {/* Left: Filters */}
          <div className="flex items-center">
            <HeaderFilters />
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
                className="pl-9 pr-4 h-10 text-sm w-36 sm:w-48 md:w-64 lg:w-72 xl:w-80"
              />
            </div>
          </form>

          {/* Right: User Menu */}
          <div id="onboarding-avatar" className="flex items-center">
            <UserMenu
              username={username}
              avatarUrl={avatarUrl}
              email={user?.email}
              userId={user.id}
            />
          </div>
        </div>
      </header>

      <OnboardingTour />

      <main className="px-6 lg:px-12 pt-4 pb-6">{children ?? <Outlet />}</main>
    </div>
  );
};

export default Layout;
