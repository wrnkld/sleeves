import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Disc3 } from "lucide-react";
import { toast } from "sonner";

// Curated classic album covers
const albumCovers = [
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/02/ae/4c/02ae4c7d-593c-8705-b505-5f2f53742062/00602547819406.rgb.jpg/600x600bb.jpg", // Louvin Brothers - Satan Is Real
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9b/e1/63/9be1630c-486d-760c-76cf-04282174700a/074646577424.jpg/600x600bb.jpg", // Miles Davis - Bitches Brew
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/5b/cb/33/5bcb3389-e9ec-0018-412b-ee24bdfef463/dj.ocupzdox.jpg/600x600bb.jpg", // Lou Reed - Street Hassle
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/7f/e0/b4/7fe0b4da-36cd-a1d0-0f19-ef3fec18e3cd/08UMGIM15742.rgb.jpg/600x600bb.jpg", // Rolling Stones - Sticky Fingers
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/b6/7b/df/b67bdff8-4e30-d46d-e869-fc0f38462f4c/08UMGIM15728.rgb.jpg/600x600bb.jpg", // Rolling Stones - Exile On Main Street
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
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/600x600bb.jpg", // Radiohead - In Rainbows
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
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/75/7e/7a/757e7acd-b66c-eda1-19a1-b6c8d8780c8d/42016.jpg/600x600bb.jpg", // Kali Malone - All Life Long
  "https://is1-ssl.mzstatic.com/image/thumb/Music5/v4/df/58/ad/df58ada0-61d7-6b41-ceb4-b219ca5dc088/093624924715.jpg/600x600bb.jpg", // Neil Young - On the Beach
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/a1/d0/8b/a1d08b04-058e-c82a-06b2-2b722ee50574/mzi.ufdnaayh.jpg/600x600bb.jpg", // Slint - Spiderland
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/c4/19/49/c4194943-0b41-5987-b2e8-193b74ea70ed/artwork.jpg/600x600bb.jpg", // Funkadelic - Maggot Brain
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/49/53/94/4953945b-7057-a740-6184-cf1869ba827e/53473.jpg/600x600bb.jpg", // Lucrecia Dalt - A Danger to Ourselves
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/85/d7/24/85d72461-40c3-b02f-77d1-9700961b23fc/5410377903340.jpg/600x600bb.jpg", // Juana Molina - Un Día
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/7b/3a/55/7b3a5503-e015-2074-7aeb-c93c745b4cb7/06UMGIM05369.rgb.jpg/600x600bb.jpg", // Lucinda Williams - Car Wheels on a Gravel Road
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bb/45/68/bb4568f3-68cd-619d-fbcb-4e179916545d/BlondCover-Final.jpg/600x600bb.jpg", // Frank Ocean - Blonde
  "https://is1-ssl.mzstatic.com/image/thumb/Music69/v4/7c/d3/9c/7cd39c21-1eec-7b23-35f8-21ace34b6712/616892339540.jpg/600x600bb.jpg", // Terry Allen - Juarez
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/17/65/46/176546c3-2fef-186f-5cdc-6edf94dac8e7/744861004462.png/600x600bb.jpg", // Pavement - Watery Domestic
  "https://is1-ssl.mzstatic.com/image/thumb/Music1/v4/f8/91/92/f89192a8-32e7-8c6e-7a11-ef06ee3a6b92/00602547428653.rgb.jpg/600x600bb.jpg", // Tame Impala - Currents
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/ec/f6/d3/ecf6d359-f3ba-251e-179c-4fb0b4e25d0c/886446484709.jpg/600x600bb.jpg", // Tyler, The Creator - Flower Boy
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/0f/a0/51/0fa05184-d6d6-fdbd-6fe1-be01bb957a23/825646279999.jpg/600x600bb.jpg", // Justice - Cross
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/10/b8/49/10b84920-2ab7-c4a8-a043-8a87c61f7fb2/886443539409.jpg/600x600bb.jpg", // The White Stripes - Elephant
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/0f/68/13/0f6813ca-d9bf-0d1e-9add-c4e82c03f5f2/801390020629.png/600x600bb.jpg", // Animal Collective - Merriweather Post Pavilion
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bf/a3/82/bfa38283-c566-10cc-8efc-daf49472cc7b/825646050949.jpg/600x600bb.jpg", // Björk - Post
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f1/61/13/f1611395-9b55-5fa9-8059-bdc2f96a7e9f/dj.lplkxtjq.jpg/600x600bb.jpg", // Led Zeppelin - Led Zeppelin III
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/7c/1e/9a/7c1e9ad0-7619-9e43-e1cd-03f55be21cfa/825646050925.jpg/600x600bb.jpg", // Joy Division - Unknown Pleasures
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/59/89/e0/5989e024-27c8-b4ce-1f7f-a4f42f0e8e00/886445635850.jpg/600x600bb.jpg", // Pink Floyd - The Dark Side of the Moon
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/07/29/f6/0729f62c-c3f1-a6d0-4c26-96bd8b04c3bd/00731451126321.rgb.jpg/600x600bb.jpg", // Stan Getz/João Gilberto - Getz/Gilberto
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/fe/fd/55/fefd55dd-45c7-9a60-3cfd-9f8c426bab5b/00602527805627.rgb.jpg/600x600bb.jpg", // The Who - Tommy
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
  const { setTheme } = useTheme();
  const [isLogin, setIsLogin] = useState(searchParams.get("mode") !== "signup");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const navigate = useNavigate();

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
