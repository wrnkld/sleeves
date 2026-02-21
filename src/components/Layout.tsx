import { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import UserMenu from "@/components/UserMenu";
import HeaderFilters from "@/components/HeaderFilters";
import { AuthProvider } from "@/contexts/AuthContext";


interface LayoutProps {
  children?: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  // Clear search term when route changes
  useEffect(() => {
    setSearchTerm("");
  }, [location.pathname]);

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

  const authValue = useMemo(() => ({ user, userId: user?.id ?? null }), [user]);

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
            />
          </div>
        </div>
      </header>

      <OnboardingTour />

      <AuthProvider value={authValue}>
        <main className="px-6 lg:px-12 py-6">{children ?? <Outlet />}</main>
      </AuthProvider>
    </div>
  );
};

export default Layout;
