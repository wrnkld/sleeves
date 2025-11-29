import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session, User } from "@supabase/supabase-js";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string>("");
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        navigate("/");
      }
    });

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      // Fetch username if logged in
      if (session?.user) {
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

    return () => subscription.unsubscribe();
  }, [navigate]);

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="flex items-center gap-4 p-4">
          <Link to="/feed" className="font-bold text-lg">
            Sleeves
          </Link>
          
          <div className="flex-1 max-w-md">
            <Input type="search" placeholder="Search..." />
          </div>

          <Link to={`/u/${username}`}>
            <Avatar>
              <AvatarFallback>
                {username?.[0]?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </header>

      <main>{children}</main>
    </div>
  );
};

export default Layout;
