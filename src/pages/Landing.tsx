import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Disc3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Fallback covers (known working URLs from Apple RSS)
const fallbackCovers = [
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/16/7c/97/167c975e-7d67-fa90-f48b-3c10ac030815/25UM1IM19008.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e5/38/40/e53840dd-764d-2a08-5efd-ff8437bbfae0/artwork.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/60/66/a9/6066a9a2-b1e8-d171-d8b3-7d044c040b94/196873751887.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/91/ff/4f/91ff4f5e-664b-d072-b7bb-d482b4a64a94/25UM1IM75428.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/42/8f/03/428f034d-2935-0b23-4f2e-20774c05a2dd/810129966565.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e9/4d/17/e94d17d9-5745-b1cb-00a2-107b7091a0b7/196873763132.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e8/77/90/e87790f8-1dd6-d64b-3d5d-6083552aca7f/25UM1IM45249.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/20/4b/93/204b9390-42cb-c42f-cf95-1c059edbef3d/25UM1IM86719.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e0/7d/47/e07d4785-e466-e1a6-78c4-ddb0069b6d1e/075679597373.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/41/74/b5/4174b5ed-2978-8f7f-ccfd-b4992c85a40a/25UM1IM73685.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/0c/29/46/0c294691-e831-8c16-6154-d72ecc94c85c/196922166921.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/0a/2b/7f/0a2b7f32-77f5-a64e-bcc2-5b6ef65bb140/25UM1IM73631.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/b4/63/c9/b463c9e7-6da1-3f65-4b4c-8c3c5f88f4ab/25UMGIM51789.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ed/db/0e/eddb0e19-df95-5cac-b7b5-5f1fc56fd0fa/25UM1IM69199.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/53/7d/f9/537df9cb-39dc-b77d-0b4b-6e0b1e5d30f9/196922413087.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/9c/6a/3a/9c6a3a6d-57c0-5e31-25d9-e79d27d93e35/196872614664.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/95/11/64/9511640f-2f7b-b88a-4a7a-ee4f67a2c665/25UMGIM48612.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/44/6a/b9/446ab9f4-6813-3788-7f36-89bc2dbb3bd8/196922317767.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/16/72/9d/16729da9-f37f-ea55-62ac-70df0a7abcf1/25UM1IM59389.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6a/33/84/6a338419-c5c5-d77c-b9bd-b8dfb95f2b87/25UM1IM29979.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e6/5e/a8/e65ea869-40f9-d57d-21c1-6e03de1f1ee6/25UMGIM44714.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/39/9e/3d/399e3de9-e660-90cf-17c7-77ec13e0a1b1/196922222078.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/03/a2/b9/03a2b916-9f1d-95d7-0ef1-e76ddcae48cd/25UMGIM38820.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/53/ad/d8/53add829-42ee-aa40-c67c-d9cc8aab3a5a/cover.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e6/0f/12/e60f12a6-0b1a-5b33-ca4a-e5e24eaee4f1/196922140143.jpg/600x600bb.jpg",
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

const COLS = 10;
const ROWS = 8;
const totalCells = COLS * ROWS * 4;

const Landing = () => {
  const { data: apiCovers } = useQuery({
    queryKey: ['landing-covers'],
    queryFn: async () => {
      const { data } = await supabase.functions.invoke('new-releases');
      if (data?.albums) {
        return data.albums.map((a: { artworkUrl: string }) => a.artworkUrl);
      }
      return [];
    },
    staleTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
  });

  // Use API data if available, otherwise fallback
  const covers = apiCovers && apiCovers.length > 0 ? apiCovers : fallbackCovers;
  
  // Create shuffled grid
  const shuffled = seededShuffle(covers, 42);
  const gridCovers = Array.from({ length: totalCells }, (_, i) => shuffled[i % shuffled.length]);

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
        <div className="bg-background border border-border p-8 md:p-12 text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <Disc3 className="w-6 h-6" />
            <h1 className="text-lg font-medium">Sleeves</h1>
          </div>
          <p className="text-sm text-muted-foreground">Track albums, make lists, and follow friends.</p>
          <div className="flex gap-3 justify-center pt-2">
            <Button size="sm" asChild>
              <Link to="/signin?mode=signup">Sign up</Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/signin">Sign in</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;