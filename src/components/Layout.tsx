import { useEffect, useState } from "react";
import { Link, useNavigate, Outlet } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Disc3, ListPlus, SlidersHorizontal } from "lucide-react";
import { OnboardingTour } from "@/components/OnboardingTour";
import UserMenu from "@/components/UserMenu";
import HeaderFilters from "@/components/HeaderFilters";
import CreateListDialog from "@/components/CreateListDialog";
import SettingsModal from "@/components/SettingsModal";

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
  const [createListOpen, setCreateListOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const navigate = useNavigate();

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
        <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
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
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-14 px-6 lg:px-12">
          {/* Left: Logo + Filters */}
          <div className="flex items-center gap-6">
            <Link 
              id="onboarding-logo"
              to="/feed" 
              className="hover:opacity-80 transition-opacity flex-shrink-0"
            >
              <Disc3 className="w-6 h-6" strokeWidth={1.5} />
            </Link>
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
                className="bg-muted/50 border-0 pl-9 pr-4 focus-visible:ring-1 focus-visible:ring-ring h-8 text-sm w-48 md:w-64 rounded-full"
              />
            </div>
          </form>

          {/* Right: Actions + User Menu */}
          <div id="onboarding-avatar" className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCreateListOpen(true)}
              className="h-8 w-8"
            >
              <ListPlus className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSettingsOpen(true)}
              className="h-8 w-8"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
            <UserMenu 
              username={username} 
              avatarUrl={avatarUrl} 
              email={user?.email} 
            />
          </div>
        </div>
      </header>

      <CreateListDialog
        userId={user.id}
        open={createListOpen}
        onOpenChange={setCreateListOpen}
        onListCreated={(listId) => {
          setCreateListOpen(false);
          navigate(`/list/${listId}`);
        }}
      />

      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />

      <OnboardingTour />

      <main className="px-6 lg:px-12 py-6">{children ?? <Outlet />}</main>
    </div>
  );
};

export default Layout;
