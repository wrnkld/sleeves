import { useEffect, useState } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { OnboardingTour } from "@/components/OnboardingTour";
import NavHeader from "@/components/NavHeader";
import { HeaderProvider, useHeader } from "@/contexts/HeaderContext";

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
    <HeaderProvider>
      <LayoutInner
        username={username}
        avatarUrl={avatarUrl}
        userInitial={username?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onSearchSubmit={handleSearch}
      >
        {children}
      </LayoutInner>
    </HeaderProvider>
  );
};

/** Inner component that can access HeaderContext */
const LayoutInner = ({
  username,
  avatarUrl,
  userInitial,
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  children,
}: {
  username: string;
  avatarUrl: string;
  userInitial: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  children?: React.ReactNode;
}) => {
  const { pageTitle, actions } = useHeader();

  return (
    <div className="min-h-screen bg-background">
      <NavHeader
        username={username}
        avatarUrl={avatarUrl}
        userInitial={userInitial}
        searchTerm={searchTerm}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
        pageTitle={pageTitle}
        actions={actions}
      />

      <OnboardingTour />

      <main className="max-w-7xl mx-auto px-4">{children ?? <Outlet />}</main>
    </div>
  );
};

export default Layout;
