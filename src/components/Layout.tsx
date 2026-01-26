import { useEffect, useState } from "react";
import { Link, useNavigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children?: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const isFeedActive = location.pathname === "/feed" || location.pathname === "/";
  const isProfileActive = location.pathname.startsWith("/u/") && location.pathname === `/u/${username}`;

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
      .select("username")
      .eq("id", userId)
      .single();
    
    if (data) {
      setUsername(data.username);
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
        <header className="sticky top-0 z-50 py-3 bg-background/80 backdrop-blur-xl">
          <div className="flex justify-center">
            <div className="w-full max-w-[33.33%] min-w-[280px] flex items-center gap-2 px-2 py-1.5 bg-muted rounded-full">
              <div className="h-8 w-20 rounded-full bg-background/50 animate-pulse" />
              <div className="flex-1 h-8 rounded-full bg-background/50 animate-pulse" />
            </div>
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
      <header className="sticky top-0 z-50 py-3 bg-background/80 backdrop-blur-xl">
        <div className="flex justify-center">
          <div className="w-full max-w-[33.33%] min-w-[280px] flex items-center gap-2 px-2 py-1.5 bg-muted rounded-full">
            {/* Nav links styled like tabs */}
            <div className="inline-flex h-10 items-center justify-center rounded-full bg-transparent p-1 text-muted-foreground">
              <Link
                to="/feed"
                className={cn(
                  "inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                  isFeedActive 
                    ? "bg-background text-foreground shadow-sm" 
                    : "hover:text-foreground"
                )}
              >
                Feed
              </Link>
              <Link
                to={username ? `/u/${username}` : "/feed"}
                className={cn(
                  "inline-flex items-center justify-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                  isProfileActive 
                    ? "bg-background text-foreground shadow-sm" 
                    : "hover:text-foreground"
                )}
              >
                Profile
              </Link>
            </div>
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  enterKeyHint="search"
                  className="bg-transparent border-0 pl-8 pr-2 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 text-sm w-full"
                />
              </div>
            </form>
          </div>
        </div>
      </header>

      <OnboardingTour />

      <main>{children ?? <Outlet />}</main>
    </div>
  );
};

export default Layout;
