import { useEffect, useState } from "react";
import { Link, useNavigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import FullScreenLoader from "@/components/FullScreenLoader";
import { HeaderProvider, useHeader } from "@/contexts/HeaderContext";
import { cn } from "@/lib/utils";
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
      <div className="min-h-screen bg-muted">
        <header className="fixed top-0 left-0 right-0 z-50 pt-3 pointer-events-none">
          <div className="mx-auto w-fit px-4">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm">
              <div className="w-6 h-6 rounded-full bg-muted animate-pulse" aria-hidden="true" />
              <div className="h-7 w-48 rounded-full bg-muted animate-pulse" aria-hidden="true" />
              <div className="w-6 h-6 rounded-full bg-muted animate-pulse" aria-hidden="true" />
            </div>
          </div>
        </header>
        {/* Empty main with same structure - no spinner, just placeholder space */}
        <main className="w-full" aria-hidden="true" />
      </div>
    );
  }

  // If not logged in, redirect will happen, so return null
  if (!user) {
    return null;
  }

  return (
    <HeaderProvider>
      <LayoutInner 
        user={user} 
        username={username} 
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        handleSearch={handleSearch}
      >
        {children}
      </LayoutInner>
    </HeaderProvider>
  );
};

interface LayoutInnerProps {
  user: User;
  username: string;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  handleSearch: (e: React.FormEvent) => void;
  children?: React.ReactNode;
}

const LayoutInner = ({ user, username, searchTerm, setSearchTerm, handleSearch, children }: LayoutInnerProps) => {
  const { header } = useHeader();
  const location = useLocation();
  
  // Determine if we're on Feed or own Profile for tab highlighting
  const isOnFeed = location.pathname === "/feed";
  const isOnOwnProfile = username && location.pathname === `/u/${username}`;
  
  // Don't highlight tabs on search, artist pages, or other users' profiles
  const showActiveTab = isOnFeed || isOnOwnProfile;

  return (
    <div className="min-h-screen bg-muted">
      {/* Top nav bar - transparent */}
      <header className="fixed top-0 left-0 right-0 z-50 h-12 flex items-center px-4 pointer-events-none">
        {/* Left: Feed & Profile tabs */}
        <nav className="flex gap-4 pointer-events-auto">
          <Link 
            to="/feed" 
            className={cn(
              "text-sm font-medium transition-colors",
              showActiveTab && isOnFeed ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Feed
          </Link>
          <Link 
            to={username ? `/u/${username}` : "/feed"}
            className={cn(
              "text-sm font-medium transition-colors",
              showActiveTab && isOnOwnProfile ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Profile
          </Link>
        </nav>
        
        {/* Center: Title or Search */}
        {header.title ? (
          <div className="flex-1 flex justify-center pointer-events-auto">
            {header.onClick ? (
              <button 
                onClick={header.onClick}
                className="text-sm font-medium hover:underline underline-offset-4"
              >
                {header.title}
              </button>
            ) : (
              <span className="text-sm font-medium">{header.title}</span>
            )}
          </div>
        ) : (
          <div className="flex-1 flex justify-center pointer-events-auto">
            <form onSubmit={handleSearch}>
              <div id="onboarding-search" className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  enterKeyHint="search"
                  className="bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-sm pl-9 pr-4 h-9 text-base md:text-sm w-48"
                />
              </div>
            </form>
          </div>
        )}
        
        {/* Right: Empty spacer to balance layout */}
        <div className="w-[72px]" />
      </header>

      <OnboardingTour />

      <main className="w-full pt-12">{children ?? <Outlet />}</main>
    </div>
  );
};

export default Layout;
