import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Disc3 } from "lucide-react";
import { toast } from "sonner";

// Seeded shuffle for consistent randomization
function seededShuffle(array: string[], seed: number) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = Math.floor((seed / 233280) * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const COLS = 15;
const ROWS = 10;
const totalCells = COLS * ROWS * 4;

const Landing = () => {
  const [searchParams] = useSearchParams();
  const { setTheme } = useTheme();
  const [isLogin, setIsLogin] = useState(searchParams.get("mode") !== "signup");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [albumCovers, setAlbumCovers] = useState<string[]>([]);
  const navigate = useNavigate();

  // Fetch album covers from database
  useEffect(() => {
    const fetchCovers = async () => {
      const { data } = await supabase
        .from("albums")
        .select("artwork_url")
        .not("artwork_url", "is", null)
        .limit(100);
      
      if (data && data.length > 0) {
        const urls = data.map(a => a.artwork_url).filter(Boolean) as string[];
        const shuffled = seededShuffle(urls, 42);
        const gridCovers = Array.from({ length: totalCells }, (_, i) => shuffled[i % shuffled.length]);
        setAlbumCovers(gridCovers);
      }
    };
    fetchCovers();
  }, []);

  // Always force light mode on landing page
  useEffect(() => {
    setTheme("light");
  }, [setTheme]);

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/feed");
      } else {
        setCheckingAuth(false);
      }
    });

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate("/feed");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        toast.success("Welcome back");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username || email.split("@")[0],
            },
            emailRedirectTo: `${window.location.origin}/`,
          },
        });

        if (error) throw error;

        toast.success("Account created successfully");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast.error("Please enter your email");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;

      toast.success("Check your email for the reset link");
      setShowForgotPassword(false);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="h-screen w-screen bg-background flex items-center justify-center">
        <Disc3 className="w-8 h-8 animate-spin" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-background relative">
      {/* Animated album grid background */}
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="animate-pan"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${COLS * 2}, 100px)`,
            gridTemplateRows: `repeat(${ROWS * 2}, 100px)`,
            gap: "4px",
          }}
        >
          {albumCovers.map((cover, i) => (
            <div
              key={i}
              className="w-[100px] h-[100px] bg-muted flex-shrink-0"
              style={{
                backgroundImage: `url(${cover})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            />
          ))}
        </div>
      </div>

      {/* Center content box */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-background border border-border p-8 md:p-12 text-left space-y-4 w-full max-w-[26rem] mx-4">
          <div className="flex items-center gap-2">
            <Disc3 className="w-6 h-6" />
            <h1 className="text-lg font-medium">
              {showForgotPassword ? "Reset password" : "Sleeves"}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {showForgotPassword 
              ? "Enter your email to receive a reset link." 
              : "Track albums, make lists, and follow friends."}
          </p>
          
          {showForgotPassword ? (
            <form onSubmit={handleForgotPassword} className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label htmlFor="email" className="text-sm">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" size="sm" className="w-full" disabled={loading}>
                {loading ? "Loading..." : "Send reset link"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleAuth} className="space-y-3 pt-2">
              {!isLogin && (
                <div className="space-y-1">
                  <Label htmlFor="username" className="text-sm">Username</Label>
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="email" className="text-sm">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="password" className="text-sm">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" size="sm" className="w-full" disabled={loading}>
                {loading ? "Loading..." : isLogin ? "Sign in" : "Sign up"}
              </Button>

              {isLogin && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </form>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                if (showForgotPassword) {
                  setShowForgotPassword(false);
                } else {
                  setIsLogin(!isLogin);
                }
              }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {showForgotPassword 
                ? "Back to sign in" 
                : isLogin 
                  ? "Need an account? Sign up" 
                  : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
