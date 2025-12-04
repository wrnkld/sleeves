import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Disc3 } from "lucide-react";

// Curated classic album covers
const albumCovers = [
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/02/ae/4c/02ae4c7d-593c-8705-b505-5f2f53742062/00602547819406.rgb.jpg/600x600bb.jpg", // Louvin Brothers - Satan Is Real
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9b/e1/63/9be1630c-486d-760c-76cf-04282174700a/074646577424.jpg/600x600bb.jpg", // Miles Davis - Bitches Brew
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/92/93/39/9293397f-a707-237e-ec7e-0ca613a67e3c/06UMGIM04143.rgb.jpg/600x600bb.jpg", // Velvet Underground & Nico
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/7f/e0/b4/7fe0b4da-36cd-a1d0-0f19-ef3fec18e3cd/08UMGIM15742.rgb.jpg/600x600bb.jpg", // Rolling Stones - Sticky Fingers
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/b6/7b/df/b67bdff8-4e30-d46d-e869-fc0f38462f4c/08UMGIM15728.rgb.jpg/600x600bb.jpg", // Rolling Stones - Exile On Main Street
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/35/bb/c4/35bbc4eb-9387-97b0-b138-64b7a949ea43/13UABIM03512.rgb.jpg/600x600bb.jpg", // Beach Boys - Pet Sounds
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/be/97/b3/be97b362-d4aa-c0d5-368f-e3a154a94671/00042284291521.rgb.jpg/600x600bb.jpg", // Nick Drake - Five Leaves Left
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/26/74/90/267490c0-d04b-7268-76cc-c346cbbec1de/5400863168971_cover.jpg/600x600bb.jpg", // Cameron Winter - Heavy Metal
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/00/1c/8d/001c8db5-c18a-a3ac-7921-b08b7cd89ac1/13ULAIM49420.rgb.jpg/600x600bb.jpg", // Roxy Music - For Your Pleasure
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/d1/c0/8c/d1c08c34-dc7b-0e5b-cb99-4dcfc8b92d06/mzm.gwxgofup.jpg/600x600bb.jpg", // T. Rex - Electric Warrior
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/1b/6a/c1/1b6ac100-8d0e-ec9d-4639-88b11ed2cdad/603497886029.jpg/600x600bb.jpg", // Television - Marquee Moon
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f9/e2/e4/f9e2e407-e1ee-4bef-28d9-4e0ad79cdf3e/cover.jpg/600x600bb.jpg", // Wire - Pink Flag
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/45/d7/17/45d71740-b204-de23-3f9e-f2f823296f1d/886443520721.jpg/600x600bb.jpg", // The Clash - London Calling
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/ee/71/42/ee71425d-6bc9-3df8-c90b-8539f59144ab/00724386649553.rgb.jpg/600x600bb.jpg", // Brian Eno - Ambient 1
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f9/7e/6b/f97e6b94-f307-ae7f-e94c-d74860a44350/887830016094.png/600x600bb.jpg", // My Bloody Valentine - Loveless
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/13/31/00/133100f5-78d4-696d-93a1-e5f312203249/5056614797756.png/600x600bb.jpg", // Aphex Twin - SAW II
  "https://is1-ssl.mzstatic.com/image/thumb/Features125/v4/b5/4c/c2/b54cc20d-03f5-f2c4-4a0d-9b51ad65af89/dj.txuslqgv.jpg/600x600bb.jpg", // Boards of Canada - MHTRTC
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/12/e3/5c/12e35c39-de5c-b501-3ef0-00f19fb3d513/56627.jpg/600x600bb.jpg", // Neutral Milk Hotel - ITAOTS
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/07/60/ba/0760ba0f-148c-b18f-d0ff-169ee96f3af5/634904078164.png/600x600bb.jpg", // Radiohead - OK Computer
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/bd/8e/13/bd8e1358-b367-a689-cb84-cebd0b067dc4/634904078263.png/600x600bb.jpg", // Radiohead - Kid A
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2d/33/99/2d33992f-4550-269a-bab2-a2558996e5c3/816.jpg/600x600bb.jpg", // Madvillain - Madvillainy
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/0d/ae/61/0dae6140-d4af-d0df-eae0-3c92eb392a33/15UMGIM11922.rgb.jpg/600x600bb.jpg", // Kendrick Lamar - TPAB
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0c/06/05/0c060581-6242-6a2a-a677-20170f2cf8da/886447710180.jpg/600x600bb.jpg", // Tyler, The Creator - IGOR
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/13/54/56/135456fb-4061-84ad-f75a-90ec8b0bc612/5056167114802_1.jpg/600x600bb.jpg", // Nick Cave - Ghosteen
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/80/4d/b7/804db7c4-b6fe-e01e-d251-40d5b5956672/744861013037.png/600x600bb.jpg", // Pavement - Wowee Zowee
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/1f/d7/ac/1fd7ac86-48f1-b786-9d7e-2fa6da5825e1/190295994068.jpg/600x600bb.jpg", // David Bowie - ChangesOneBowie
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f8/ff/c0/f8ffc056-55b4-2033-657d-32492d1eea25/827969239926.jpg/600x600bb.jpg", // Bob Dylan - Highway 61 Revisited
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/0b/df/50/0bdf50bb-b6bb-2ea5-6943-b092fa81f1e7/075679905413.jpg/600x600bb.jpg", // Young Thug - JEFFERY
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/51/8a/48/518a48b5-4dfe-3867-46df-ae60e1a0dd46/191401152068.png/600x600bb.jpg", // Perfume Genius - Ugly Season
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/09/66/4a/09664ac6-1382-2c23-7d4d-6cc37ae7ecea/191401202978.png/600x600bb.jpg", // Kim Gordon - The Collective
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/66/fd/8a/66fd8a22-a1a7-f05f-0c6d-31b6ffc56d2b/184923135367_cover.jpg/600x600bb.jpg", // Cate Le Bon - Michelangelo Dying
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/df/f4/c6/dff4c6a9-e47e-86d7-b079-d13dc3a7b06d/dj.sljtdyix.jpg/600x600bb.jpg", // Mary Lattimore - Silver Ladders
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/fb/be/0f/fbbe0fc3-82c3-6ff1-d25b-e74e35db4bc0/45064.jpg/600x600bb.jpg", // Kali Malone - The Sacrificial Code
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/bd/8d/58/bd8d5804-6954-fa63-08e5-2fa6a20832dc/098787140262.png/600x600bb.jpg", // Lael Neale - Acquainted with Night
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/a9/c5/c0/a9c5c04c-c07e-1ff0-0890-a0b2e92c19b2/cover.jpg/600x600bb.jpg", // Nina Nastasia - The Blackened Air
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/b2/2a/7d/b22a7dcf-8c4f-5ee9-dabc-3ded78fd9c63/34090.jpg/600x600bb.jpg", // Lucrecia Dalt - ¡Ay!
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/82/9e/c2/829ec248-186c-c43b-eac3-31548c16b0e3/198391777547.jpg/600x600bb.jpg", // Mabe Fratti - Sentir Que No Sabes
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

// Pre-compute shuffled grid
const shuffled = seededShuffle(albumCovers, 42);
const gridCovers = Array.from({ length: totalCells }, (_, i) => shuffled[i % shuffled.length]);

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