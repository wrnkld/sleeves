import { useEffect, useState } from "react";
import { Link, useNavigate, Outlet } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Search, Disc3 } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import FullScreenLoader from "@/components/FullScreenLoader";

interface LayoutProps {
  children?: React.ReactNode;
}

/**
 * Main layout component that wraps all authenticated pages.
 * 
 * Handles:
 * - Authentication state management
 * - User profile data (username, avatar)
 * - Global search functionality
 * - Real-time profile updates via Supabase subscriptions
 * 
 * Shows loading spinner while checking auth status to prevent flash of unauthenticated content.
 * Redirects to landing page if user is not authenticated.
 * 
 * @param children - Page content to render
 */
const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    
    // Check for existing session first (handles page refresh)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);

      // Redirect to landing if not logged in
      if (!session) {
        navigate("/", { replace: true });
      } else {
        // Fetch username and avatar if logged in
        loadProfile(session.user.id);
      }
    });

    // Set up auth state listener - only handle explicit sign in/out events
    // This prevents unnecessary re-renders on token refresh
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      
      // Only react to explicit auth events, not token refreshes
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

  // Listen for real-time profile updates (e.g., when user updates their profile)
  // This keeps the header avatar/username in sync without page refresh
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
          filter: `id=eq.${user.id}`, // Only listen to updates for current user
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

  /**
   * Loads user profile data (username and avatar) from database.
   * Called on initial load and when auth state changes.
   */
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

  // Show loading state while checking auth - skeleton matches final layout exactly to prevent jump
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
        {/* Empty main with same structure - no spinner, just placeholder space */}
        <main className="max-w-7xl mx-auto px-4" aria-hidden="true" />
      </div>
    );
  }

  // If not logged in, redirect will happen, so return null
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 pt-3">
        <div className="mx-auto w-fit px-4">
          <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
            <Link 
              id="onboarding-logo"
              to="/feed" 
              className="flex-shrink-0 group relative"
            >
              {/* Default icon */}
              <Disc3 className="w-6 h-6 group-hover:opacity-0 transition-opacity" strokeWidth={1.5} />
              {/* Gradient icon on hover */}
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="24" 
                height="24" 
                viewBox="0 0 24 24" 
                fill="none" 
                strokeWidth="1.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                className="w-6 h-6 absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <defs>
                  <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="hsl(199, 89%, 48%)" />
                    <stop offset="25%" stopColor="hsl(160, 84%, 39%)" />
                    <stop offset="50%" stopColor="hsl(38, 92%, 50%)" />
                    <stop offset="75%" stopColor="hsl(292, 84%, 61%)" />
                    <stop offset="100%" stopColor="hsl(258, 90%, 66%)" />
                  </linearGradient>
                </defs>
                <circle cx="12" cy="12" r="10" stroke="url(#logo-gradient)" />
                <circle cx="12" cy="12" r="4" stroke="url(#logo-gradient)" />
                <path d="M12 12h.01" stroke="url(#logo-gradient)" />
              </svg>
            </Link>
            
            <form onSubmit={handleSearch} className="flex-shrink-0">
              <div id="onboarding-search" className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  enterKeyHint="search"
                  className="bg-transparent border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-7 text-base md:text-sm w-48"
                />
              </div>
            </form>

            <Link 
              id="onboarding-avatar"
              to={username ? `/u/${username}` : "/feed"}
              className="hover:opacity-80 transition-opacity flex-shrink-0"
            >
              <Avatar className="w-6 h-6">
                {avatarUrl && <AvatarImage src={avatarUrl} />}
                <AvatarFallback className="text-xs">
                  {username?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          </div>
        </div>
      </header>

      <OnboardingTour />

      <main className="max-w-7xl mx-auto px-4">{children ?? <Outlet />}</main>
    </div>
  );
};

export default Layout;
