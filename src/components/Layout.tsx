import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import Logo from "@/components/Logo";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check for existing session first
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      // Redirect to auth if not logged in
      if (!session) {
        navigate("/");
      } else {
        // Fetch username if logged in
        setTimeout(() => {
          supabase
            .from("profiles")
            .select("username")
            .eq("id", session.user.id)
            .single()
            .then(({ data }) => {
              if (data) {
                setUsername(data.username);
              }
            });
        }, 0);
      }
    });

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        navigate("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background border-b h-16">
        <div className="flex items-stretch h-full">
          {/* Logo corner */}
          <div className="w-16 h-16 flex items-center justify-center border-r hover:bg-muted/50 transition-colors">
            <Link to="/feed">
              <Logo />
            </Link>
          </div>
          
          {/* Search input */}
          <form onSubmit={handleSearch} className="flex-1 flex items-center px-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Search albums, artists, lists" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-transparent border-0 pl-10 focus-visible:ring-0 focus-visible:ring-offset-0"
              />
            </div>
          </form>

          {/* Avatar corner */}
          <div className="w-16 h-16 flex items-center justify-center border-l hover:bg-muted/50 transition-colors">
            <Link to={`/u/${username}`}>
              <Avatar className="w-8 h-8">
                <AvatarFallback className="text-sm">
                  {username?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
};

export default Layout;
