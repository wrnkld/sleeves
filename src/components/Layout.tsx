import { useEffect, useState } from "react";
import { Link, useNavigate, Outlet, useLocation } from "react-router-dom";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, UserPen, Moon, LogOut, Check } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import { cn } from "@/lib/utils";
import AlbumPanel from "@/components/AlbumPanel";
import FollowButton from "@/components/FollowButton";
import { useProfileActions } from "@/contexts/ProfileActionsContext";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface LayoutProps {
  children?: React.ReactNode;
}

/**
 * Main layout component that wraps all authenticated pages.
 */
const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);

      if (!session) {
        navigate("/", { replace: true });
      } else {
        loadProfile(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        navigate("/", { replace: true });
      } else if (event === 'SIGNED_IN') {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          loadProfile(session.user.id);
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new) {
            setUsername(payload.new.username);
            setAvatarUrl(payload.new.avatar_url || "");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("username, avatar_url")
      .eq("id", userId)
      .single();
    
    if (data) {
      setUsername(data.username);
      setAvatarUrl(data.avatar_url || "");
    }
  };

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
        <header className="sticky top-0 z-50 pt-3">
          <div className="mx-auto w-fit px-4">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
              <div className="w-6 h-6 rounded-full bg-muted animate-pulse" aria-hidden="true" />
              <div className="h-7 w-48 rounded-full bg-muted animate-pulse" aria-hidden="true" />
              <div className="w-6 h-6 rounded-full bg-muted animate-pulse" aria-hidden="true" />
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4" aria-hidden="true" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const { theme, setTheme } = useTheme();
  const profileActions = useProfileActions();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 pt-3">
        <div className="max-w-7xl mx-auto px-8 relative flex items-center justify-between">
          {/* Left: Navigation tabs */}
          <div className="flex items-center rounded-full bg-muted p-1">
            <Link
              to="/feed"
              className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-full px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-all",
                location.pathname === "/feed"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Feed
            </Link>
            <Link
              to={username ? `/u/${username}` : "/feed"}
              className={cn(
                "inline-flex items-center justify-center whitespace-nowrap rounded-full px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-all",
                location.pathname.startsWith("/u/")
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Profile
            </Link>
          </div>

          {/* Center: Search input */}
          <form onSubmit={handleSearch} className="absolute left-1/2 -translate-x-1/2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
            <div id="onboarding-search" className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Search" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                enterKeyHint="search"
                className="bg-transparent border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-6 md:h-7 text-xs md:text-sm w-36 md:w-48"
              />
            </div>
          </form>

          {/* Right: Profile actions */}
          <div className="flex items-center gap-2">
            {profileActions.isOwnProfile ? (
              <TooltipProvider delayDuration={300}>
                <div className="flex gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={profileActions.onEditProfile}
                      >
                        <UserPen className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Edit profile</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn("h-8", theme === "dark" ? "w-auto px-2 gap-1" : "w-8")}
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                      >
                        <Moon className="w-4 h-4" />
                        {theme === "dark" && <Check className="w-3 h-3" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{theme === "dark" ? "Light mode" : "Dark mode"}</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={profileActions.onSignOut}
                      >
                        <LogOut className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Sign out</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </TooltipProvider>
            ) : profileActions.profileUserId && profileActions.currentUserId ? (
              <FollowButton
                profileUserId={profileActions.profileUserId}
                currentUserId={profileActions.currentUserId}
                initialIsFollowing={profileActions.isFollowing}
                onFollowChange={profileActions.onFollowChange}
              />
            ) : null}
          </div>
        </div>
      </header>

      <OnboardingTour />

      <main>{children ?? <Outlet />}</main>

      {/* Album Modal */}
      <AlbumPanel />
    </div>
  );
};

export default Layout;
