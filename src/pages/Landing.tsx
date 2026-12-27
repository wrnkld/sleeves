import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CircleAlert, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import FullScreenLoader from "@/components/FullScreenLoader";
import logoSvg from "@/assets/logo.svg";

// Curated classic album covers
const albumCovers = [
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/02/ae/4c/02ae4c7d-593c-8705-b505-5f2f53742062/00602547819406.rgb.jpg/600x600bb.jpg", // Louvin Brothers - Satan Is Real
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9b/e1/63/9be1630c-486d-760c-76cf-04282174700a/074646577424.jpg/600x600bb.jpg", // Miles Davis - Bitches Brew
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/5b/cb/33/5bcb3389-e9ec-0018-412b-ee24bdfef463/dj.ocupzdox.jpg/600x600bb.jpg", // Lou Reed - Street Hassle
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/7f/e0/b4/7fe0b4da-36cd-a1d0-0f19-ef3fec18e3cd/08UMGIM15742.rgb.jpg/600x600bb.jpg", // Rolling Stones - Sticky Fingers
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/35/bb/c4/35bbc4eb-9387-97b0-b138-64b7a949ea43/13UABIM03512.rgb.jpg/600x600bb.jpg", // Beach Boys - Pet Sounds
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/66/d5/9a/66d59a9f-c2d4-8da2-7053-ea2e97f0b7f7/21UMGIM38174.rgb.jpg/600x600bb.jpg", // Nick Drake - Pink Moon
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/26/74/90/267490c0-d04b-7268-76cc-c346cbbec1de/5400863168971_cover.jpg/600x600bb.jpg", // Cameron Winter - Heavy Metal
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b6/01/65/b6016530-5958-f2fb-d25d-e6bce8636cc6/13UABIM30879.rgb.jpg/600x600bb.jpg", // Roxy Music - Country Life
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/d1/c0/8c/d1c08c34-dc7b-0e5b-cb99-4dcfc8b92d06/mzm.gwxgofup.jpg/600x600bb.jpg", // T. Rex - Electric Warrior
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f9/e2/e4/f9e2e407-e1ee-4bef-28d9-4e0ad79cdf3e/cover.jpg/600x600bb.jpg", // Wire - Pink Flag
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/45/d7/17/45d71740-b204-de23-3f9e-f2f823296f1d/886443520721.jpg/600x600bb.jpg", // The Clash - London Calling
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/ee/71/42/ee71425d-6bc9-3df8-c90b-8539f59144ab/00724386649553.rgb.jpg/600x600bb.jpg", // Brian Eno - Ambient 1
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/d2/bc/83/d2bc8338-1acb-b518-ad8b-68d16cea0d62/075597996630.jpg/600x600bb.jpg", // Laurie Anderson - Big Science
  "https://is1-ssl.mzstatic.com/image/thumb/Features125/v4/b5/4c/c2/b54cc20d-03f5-f2c4-4a0d-9b51ad65af89/dj.txuslqgv.jpg/600x600bb.jpg", // Boards of Canada - MHTRTC
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/12/e3/5c/12e35c39-de5c-b501-3ef0-00f19fb3d513/56627.jpg/600x600bb.jpg", // Neutral Milk Hotel - ITAOTS
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2d/33/99/2d33992f-4550-269a-bab2-a2558996e5c3/816.jpg/600x600bb.jpg", // Madvillain - Madvillainy
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/0d/ae/61/0dae6140-d4af-d0df-eae0-3c92eb392a33/15UMGIM11922.rgb.jpg/600x600bb.jpg", // Kendrick Lamar - TPAB
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0c/06/05/0c060581-6242-6a2a-a677-20170f2cf8da/886447710180.jpg/600x600bb.jpg", // Tyler, The Creator - IGOR
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8d/9c/ea/8d9ceac6-41c3-aeea-2a1f-df77573cbfd6/781484094920.png/600x600bb.jpg", // Bitchin Bajas - Inland See
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/af/5c/40/af5c40a1-54b1-855d-3da2-f875efbd8372/06UMGIM04169.rgb.jpg/600x600bb.jpg", // Alice Coltrane - Journey in Satchidananda
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/32/aa/3e/32aa3eeb-830e-e378-dd40-ac2b701066d8/825646123582.jpg/600x600bb.jpg", // David Bowie - Aladdin Sane
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f8/ff/c0/f8ffc056-55b4-2033-657d-32492d1eea25/827969239926.jpg/600x600bb.jpg", // Bob Dylan - Highway 61 Revisited
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/0b/df/50/0bdf50bb-b6bb-2ea5-6943-b092fa81f1e7/075679905413.jpg/600x600bb.jpg", // Young Thug - JEFFERY
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2b/82/d5/2b82d50c-e3c2-3881-260c-8e94f36d6ef6/191401210577.png/600x600bb.jpg", // Perfume Genius - Glory
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/66/fd/8a/66fd8a22-a1a7-f05f-0c6d-31b6ffc56d2b/184923135367_cover.jpg/600x600bb.jpg", // Cate Le Bon - Michelangelo Dying
  "https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/b0/ab/7b/b0ab7ba3-f1c0-d40c-8f3d-5707c5cd6ca0/634457916302.jpg/600x600bb.jpg", // Mary Lattimore - New Rain Duets
  "https://is1-ssl.mzstatic.com/image/thumb/Music5/v4/df/58/ad/df58ada0-61d7-6b41-ceb4-b219ca5dc088/093624924715.jpg/600x600bb.jpg", // Neil Young - On the Beach
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/c4/19/49/c4194943-0b41-5987-b2e8-193b74ea70ed/artwork.jpg/600x600bb.jpg", // Funkadelic - Maggot Brain
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/85/d7/24/85d72461-40c3-b02f-77d1-9700961b23fc/5410377903340.jpg/600x600bb.jpg", // Juana Molina - Un Día
  "https://is1-ssl.mzstatic.com/image/thumb/Music69/v4/7c/d3/9c/7cd39c21-1eec-7b23-35f8-21ace34b6712/616892339540.jpg/600x600bb.jpg", // Terry Allen - Juarez
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/17/65/46/176546c3-2fef-186f-5cdc-6edf94dac8e7/744861004462.png/600x600bb.jpg", // Pavement - Watery Domestic
  // New additions
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a8/2e/b4/a82eb490-f30a-a321-461a-0383c88fec95/15UMGIM23316.rgb.jpg/600x600bb.jpg", // Tame Impala - Currents
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/fd/fd/8c/fdfd8c26-b8f9-4768-41d3-b24773250c65/886446605814.jpg/600x600bb.jpg", // Tyler, The Creator - Flower Boy
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/bd/8e/13/bd8e1358-b367-a689-cb84-cebd0b067dc4/634904078263.png/600x600bb.jpg", // Radiohead - Kid A
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/62/e4/01/62e40187-e672-17e5-f31f-9aee262703a3/mzi.bifzeufu.jpg/600x600bb.jpg", // Justice - † (Cross)
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/48/b5/b9/48b5b90e-ba1e-08ff-1217-9e479afdad5d/196589901750.jpg/600x600bb.jpg", // The White Stripes - Elephant
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/64/79/67/64796709-9482-2221-b1b7-64cdbe1b99f2/dj.fuppzyzi.jpg/600x600bb.jpg", // Animal Collective - Merriweather Post Pavilion
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/69/62/1c/69621c9a-514f-00cf-1de6-6e49f004fb28/075596174060.jpg/600x600bb.jpg", // Björk - Post
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/62/fd/14/62fd14aa-d202-a86a-d948-0a5550b35fc3/dj.rkzuiqye.jpg/600x600bb.jpg", // Led Zeppelin - Led Zeppelin III
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/13/90/c0/1390c072-4249-3739-7b3d-fd73ee4a5698/825646562831.jpg/600x600bb.jpg", // Joy Division - Unknown Pleasures
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/49/86/18/49861852-877b-0992-fa27-58b25fa032b5/196589805232.jpg/600x600bb.jpg", // Pink Floyd - The Dark Side of the Moon
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/54/04/b8/5404b8fd-3dbf-9fe1-0513-4611c4dec84e/06UMGIM14182.rgb.jpg/600x600bb.jpg", // Stan Getz/João Gilberto - Getz/Gilberto
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/f3/22/7f/f3227fd3-758e-2728-7db2-25b29373c8ae/18UMGIM35635.rgb.jpg/600x600bb.jpg", // The Who - Tommy
  // Alt-country additions
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/58/64/dc/5864dce6-9575-b3f3-baa3-e4873598130a/00602567246824.rgb.jpg/600x600bb.jpg", // Flying Burrito Brothers - The Gilded Palace of Sin
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/79/1d/3c/791d3cfe-d1b0-67a9-acbd-559fd83b3401/075597966961.jpg/600x600bb.jpg", // Wilco - Yankee Hotel Foxtrot
  "https://is1-ssl.mzstatic.com/image/thumb/Features114/v4/e1/e3/fe/e1e3fe7a-2529-7693-875a-d2d5d6ae53a1/dj.chvgianr.tif/600x600bb.jpg", // Gillian Welch - Time (The Revelator)
  "https://is1-ssl.mzstatic.com/image/thumb/Music/v4/fd/c4/e5/fdc4e589-3799-4d35-c694-fe1725bb57d5/655035066219.jpg/600x600bb.jpg", // Spacin' - Deep Thuds
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/bd/3b/a9/bd3ba9fb-9609-144f-bcfe-ead67b5f6ab3/196589564931.jpg/600x600bb.jpg", // SZA - SOS
];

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

// Pre-compute shuffled grid
const shuffled = seededShuffle(albumCovers, 42);
const gridCovers = Array.from({ length: totalCells }, (_, i) => shuffled[i % shuffled.length]);

const Landing = () => {
  const [searchParams] = useSearchParams();
  const [isLogin, setIsLogin] = useState(searchParams.get("mode") !== "signup");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showCheckEmail, setShowCheckEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const savedThemeRef = useRef<string | undefined>(undefined);

  // Force light mode on landing page, restore user's theme when leaving
  useEffect(() => {
    savedThemeRef.current = theme;
    setTheme("light");
    
    return () => {
      // Restore the user's preferred theme when unmounting
      if (savedThemeRef.current && savedThemeRef.current !== "light") {
        setTheme(savedThemeRef.current);
      }
    };
  }, []);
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
        if (!username.trim()) {
          throw new Error("Username is required");
        }
        
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username.trim(),
              first_name: firstName.trim() || null,
              last_name: lastName.trim() || null,
            },
            emailRedirectTo: `${window.location.origin}/`,
          },
        });

        if (error) throw error;

        // Send the welcome email
        if (data.user) {
          try {
            await supabase.functions.invoke("send-account-email", {
              body: { templateName: "welcome", recipientEmail: email },
            });
          } catch (emailError) {
            console.error("Failed to send welcome email:", emailError);
          }
        }

        // Show check email state if email confirmation is required
        // (identities array is empty when confirmation is pending)
        if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
          setShowCheckEmail(true);
          toast.success("Check your email to confirm your account");
        } else {
          toast.success("Welcome to Sleeves!");
        }
      }
    } catch (error: any) {
      const message = error.message?.replace(" credentials", "") || "Login failed";
      toast.error(message, { icon: <CircleAlert className="h-4 w-4" /> });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast.error("Please enter your email", { icon: <CircleAlert className="h-4 w-4" /> });
      return;
    }

    setLoading(true);

    try {
      // Only the bare address is an allowed return address; it forwards to www with the link intact.
      const origin = window.location.origin.replace("://www.", "://");
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/reset-password`,
      });

      if (error) throw error;

      toast.success("Check your email for the reset link");
      setShowForgotPassword(false);
    } catch (error: any) {
      toast.error(error.message, { icon: <CircleAlert className="h-4 w-4" /> });
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen w-full bg-background">
        <main className="max-w-7xl mx-auto px-4">
          <FullScreenLoader />
        </main>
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
          {gridCovers.map((cover, i) => (
            <img
              key={i}
              src={cover}
              alt=""
              className="w-[100px] h-[100px] object-cover block bg-muted"
              onError={(e) => {
                e.currentTarget.src = '';
                e.currentTarget.className = 'w-[100px] h-[100px] bg-muted block';
              }}
            />
          ))}
        </div>
      </div>

      {/* Center content box */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-background border border-border rounded-md p-8 md:p-12 space-y-6 w-full max-w-[26rem] mx-4">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-5">
              <div className="absolute -inset-1 bg-primary/5 blur-md rounded-full opacity-50" aria-hidden="true" />
              {/* Vinyl record peeking out */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none animate-record-peek origin-center"
                aria-hidden="true"
              >
                <div className="relative w-[88%] h-[88%] rounded-full bg-zinc-900 shadow-md ring-1 ring-black/30 flex items-center justify-center">
                  <div className="absolute w-[92%] h-[92%] rounded-full border border-white/10" />
                  <div className="absolute w-[80%] h-[80%] rounded-full border border-white/10" />
                  <div className="absolute w-[68%] h-[68%] rounded-full border border-white/10" />
                  <div className="absolute w-[56%] h-[56%] rounded-full border border-white/10" />
                  <div className="absolute w-[44%] h-[44%] rounded-full border border-white/10" />
                  <div className="absolute w-[28%] h-[28%] rounded-full bg-primary/90" />
                  <div className="absolute w-[6%] h-[6%] rounded-full bg-zinc-900" />
                </div>
              </div>
              <img
                src={logoSvg}
                alt="Sleeves"
                className="relative w-14 h-14 rounded-2xl shadow-[0_8px_24px_-6px_hsl(var(--foreground)/0.18)] ring-1 ring-border/40"
              />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight mb-2">Sleeves</h1>
            <p className="text-sm text-muted-foreground leading-snug">
              {showCheckEmail
                ? "Check your email to confirm your account."
                : showForgotPassword
                  ? "Enter your email to receive a reset link."
                  : "Track albums, make lists, and follow friends."}
            </p>
          </div>
          
          {!showCheckEmail && !showForgotPassword && (
            <Tabs value={isLogin ? "signin" : "signup"} onValueChange={(v) => setIsLogin(v === "signin")} className="w-full">
              <TabsList className="w-full">
                <TabsTrigger value="signin" className="flex-1">Sign in</TabsTrigger>
                <TabsTrigger value="signup" className="flex-1">Sign up</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          
          {showCheckEmail ? (
            <div className="pt-2">
            <Button 
                className="w-full h-10" 
                onClick={() => {
                  setShowCheckEmail(false);
                  setIsLogin(true);
                }}
              >
                Back to sign in
              </Button>
            </div>
          ) : showForgotPassword ? (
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

              <Button type="submit" className="w-full h-10" disabled={loading}>
                {loading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                Send reset link
              </Button>
            </form>
          ) : (
            <form onSubmit={handleAuth} className="space-y-3 pt-2">
              {!isLogin && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="firstName" className="text-sm">First name</Label>
                      <Input
                        id="firstName"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="lastName" className="text-sm">Last name</Label>
                      <Input
                        id="lastName"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                      />
                    </div>
                  </div>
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
                </>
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


              <Button type="submit" className="w-full h-10" disabled={loading}>
                {loading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {isLogin ? "Sign in" : "Sign up"}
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

          {!showCheckEmail && showForgotPassword && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowForgotPassword(false)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Back to sign in
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Landing;
