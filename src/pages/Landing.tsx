import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Disc3 } from "lucide-react";

const albumCovers = [
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/3b/c3/80/3bc38021-d755-d689-43d2-775c6071b226/24UM1IM07582.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music/d5/10/56/mzi.bvpoqeaf.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/dc/2c/f6/dc2cf60b-6420-983d-1138-21f97c1ccd9d/24UMGIM12739.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/69/09/b6/6909b604-c967-e6cf-6b9b-dba54e42a2f2/22CRGIM33543.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/95/ae/80/95ae8046-a6b9-e493-0def-5ae33d63f43a/196873722672.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music3/v4/64/88/24/64882475-54c9-ef6d-1168-ae3b932d7e21/889211096800.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/b8/b9/09/b8b9093b-00e9-41cc-ab12-804ac53492d5/781484059226.png/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/2a/e7/69/2ae76967-b94e-3b80-a079-93202eeb6157/886445151930.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/41/c9/d0/41c9d006-741d-b94e-09d7-cb02fc75cbc7/781484064824.png/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/22/d4/3e/22d43e42-f2fa-eb99-7f14-93843ed7abee/744861026037.png/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ef/db/1b/efdb1bd9-a334-17b2-a8f9-b7d4cc9ad0c1/5016958105853.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/7c/c4/e5/7cc4e501-6b09-b379-bb54-a40de4615aa3/22UM1IM33313.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/0e/cf/c9/0ecfc9cd-e26f-7e78-58e3-d3463b9c563a/603497863211.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/66/70/b7/6670b72d-4b60-f809-c671-3049cc76ef9c/075597980929.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/b7/39/f5/b739f599-a321-9ddf-9691-6f888bd46f97/00602527874692.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8d/9c/ea/8d9ceac6-41c3-aeea-2a1f-df77573cbfd6/781484094920.png/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music/v4/55/33/7e/55337e95-d781-1057-cd6a-94ee425b6850/5099930156159.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/13/95/65/13956503-b669-dd7b-84b9-43197e15e673/19UM1IM00437.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/cd/a0/62/cda06285-b009-5420-423d-a4e2767329b7/075597993967.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0e/96/6a/0e966a38-e4f6-9dc7-2736-4965d0007a9b/00602547566416.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music18/v4/ed/08/ce/ed08cea4-f4b0-59a5-f0b3-ab3da30d746c/cover.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/20/4b/93/204b9390-42cb-c42f-cf95-1c059edbef3d/25UM1IM86719.rgb.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music/v4/e8/9c/e5/e89ce5e6-fb89-f7ed-9272-4aef5fe64186/wilcoVTE.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/a8/fe/8c/a8fe8c8c-4c77-a29a-2310-2623b618c5ce/196871169394.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/9a/9a/1c/9a9a1c46-ea11-6e2d-0a8e-569af17daa61/075597896954.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music5/v4/7e/cb/0d/7ecb0d2f-3662-65d6-e949-2f9e699974b5/075597954432.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/3e/93/59/3e9359d0-d598-cc28-a19b-b634befb782f/196871169462.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Features4/v4/44/4d/06/444d06b6-40e3-28c1-c72c-bd04f2b7570d/dj.tjsdovht.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/55/71/6c/55716cc7-aeb8-5b2d-f4f1-e8e6022e625e/781484068020.png/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/7d/f3/43/7df3431a-e83f-4578-611c-0314e983d32d/195081631530.jpg/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/28/84/94/288494f3-d368-3e57-d9c6-26307263ed04/191401215374.png/600x600bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/c1/cc/99/c1cc9932-d90e-8204-6153-2404e35c871e/artwork.jpg/600x600bb.jpg",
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

const COLS = 16;
const ROWS = 12;
const totalCells = COLS * ROWS * 4;

// Create shuffled grid
const gridCovers = Array.from({ length: totalCells }, (_, i) => {
  const shuffled = seededShuffle(albumCovers, i * 7);
  return shuffled[i % shuffled.length];
});

const Landing = () => {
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
              className="w-[100px] h-[100px] object-cover block"
              loading="lazy"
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
