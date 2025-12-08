import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Search, Disc3 } from "lucide-react";
import { toast } from "sonner";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    
    // Check for existing session first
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

  // Listen for profile updates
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
      .select("username, avatar_url, email_verified")
      .eq("id", userId)
      .single();
    
    if (data) {
      setUsername(data.username);
      setAvatarUrl(data.avatar_url || "");
      setEmailVerified(data.email_verified ?? false);
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email || !user?.id) return;
    
    try {
      await supabase.functions.invoke("send-verification-email", {
        body: {
          userId: user.id,
          email: user.email,
        },
      });
      toast.success("Verification email sent");
    } catch (error) {
      console.error("Failed to resend verification:", error);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Disc3 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Block unverified users
  if (emailVerified === false) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="bg-background border border-border rounded-md p-8 md:p-12 space-y-6 w-full max-w-[26rem] mx-4 text-center">
          <Disc3 className="w-8 h-8 mx-auto" strokeWidth={1.5} />
          <div className="space-y-1">
            <h1 className="text-lg font-medium">Verify your email</h1>
            <p className="text-sm text-muted-foreground">
              Check your inbox for a verification link. Once verified, you can start using Sleeves.
            </p>
          </div>
          <div className="space-y-2">
            <button
              onClick={handleResendVerification}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Resend verification email
            </button>
            <div>
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  navigate("/");
                }}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 pt-3">
        <div className="mx-auto w-fit px-4">
          <div className="flex items-center gap-2 px-2 py-1.5 bg-background/80 backdrop-blur-2xl border border-border rounded-full shadow-lg">
            <Link to="/feed" className="hover:opacity-80 transition-opacity flex-shrink-0">
              <Disc3 className="w-6 h-6" strokeWidth={1.5} />
            </Link>
            
            <form onSubmit={handleSearch} className="flex-shrink-0">
              <div className="relative">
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

      <main className="max-w-7xl mx-auto px-4">{children}</main>
    </div>
  );
};

export default Layout;
