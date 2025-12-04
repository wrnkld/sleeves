import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Disc3 } from "lucide-react";

const albumCovers = [
  // Jazz Classics
  "https://is1-ssl.mzstatic.com/image/thumb/Music/7f/9f/d6/mzi.vtnaewef.jpg/600x600bb.jpg", // Kind of Blue - Miles Davis
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/9b/e1/63/9be1630c-486d-760c-76cf-04282174700a/074646577424.jpg/600x600bb.jpg", // Bitches Brew - Miles Davis
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/4e/2f/8b/4e2f8b1f-7e14-1ce4-1c76-4683b1b9173d/603497847549.jpg/600x600bb.jpg", // Giant Steps - Coltrane
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/e5/24/aa/e524aacd-467b-66f3-8931-0fcd6750a4b9/08UMGIM07914.rgb.jpg/600x600bb.jpg", // A Love Supreme - Coltrane
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/f9/de/2a/f9de2ab8-9a6b-16b5-c8fb-be42c3ac8c89/mzi.ehzxbvfr.jpg/600x600bb.jpg", // Brilliant Corners - Monk
  
  // Velvet Underground
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/92/93/39/9293397f-a707-237e-ec7e-0ca613a67e3c/06UMGIM04143.rgb.jpg/600x600bb.jpg", // VU & Nico
  "https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/ee/ac/91/eeac9154-5178-ebbc-be57-81bfb11f8ce7/00602537589678.rgb.jpg/600x600bb.jpg", // White Light/White Heat
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/26/80/32/268032ca-7ce0-8e74-5e42-7dc06e4cf6a7/00602537604562.rgb.jpg/600x600bb.jpg", // VU (self-titled)
  
  // Rolling Stones
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/7f/e0/b4/7fe0b4da-36cd-a1d0-0f19-ef3fec18e3cd/08UMGIM15742.rgb.jpg/600x600bb.jpg", // Sticky Fingers
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/b6/7b/df/b67bdff8-4e30-d46d-e869-fc0f38462f4c/08UMGIM15728.rgb.jpg/600x600bb.jpg", // Exile on Main Street
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/69/64/67/696467fe-9ed1-b65e-1016-a10d07e6464d/20UMGIM14087.rgb.jpg/600x600bb.jpg", // Let It Bleed
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c5/54/9c/c5549c66-85ed-bb27-72e3-a9b0c559d24e/14UMGIM47821.rgb.jpg/600x600bb.jpg", // Beggars Banquet
  
  // Beach Boys / Nick Drake
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/35/bb/c4/35bbc4eb-9387-97b0-b138-64b7a949ea43/13UABIM03512.rgb.jpg/600x600bb.jpg", // Pet Sounds
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/66/d5/9a/66d59a9f-c2d4-8da2-7053-ea2e97f0b7f7/21UMGIM38174.rgb.jpg/600x600bb.jpg", // Pink Moon
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/84/0e/9b/840e9bb9-1dea-3cee-aec9-6d4c7ce0d68b/21UMGIM38172.rgb.jpg/600x600bb.jpg", // Five Leaves Left
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0b/89/4a/0b894ad5-3d7f-09bb-4a01-38ab90c34a42/21UMGIM38173.rgb.jpg/600x600bb.jpg", // Bryter Layter
  
  // Van Morrison / Can
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/88/91/1b/88911b7b-a63f-4624-3fb1-2976b628c59a/603497886340.jpg/600x600bb.jpg", // Astral Weeks
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/83/b5/ea/83b5ea5e-71c7-4a3f-4c8c-0aba29b0e6ef/mzi.ceofjlqz.jpg/600x600bb.jpg", // Tago Mago - Can
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/44/cb/35/44cb352f-e4ae-8a31-1d4d-a9a5b7a1e2ab/mzi.lhtyxfxf.jpg/600x600bb.jpg", // Ege Bamyasi - Can
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0d/d4/05/0dd4053e-7be4-e6b9-dc10-a27d7f3ab9e0/mzi.gxjwqyqn.jpg/600x600bb.jpg", // Future Days - Can
  
  // 70s/80s Punk & Post-Punk
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/1b/6a/c1/1b6ac100-8d0e-ec9d-4639-88b11ed2cdad/603497886029.jpg/600x600bb.jpg", // Marquee Moon - Television
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f9/e2/e4/f9e2e407-e1ee-4bef-28d9-4e0ad79cdf3e/cover.jpg/600x600bb.jpg", // Pink Flag - Wire
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/45/d7/17/45d71740-b204-de23-3f9e-f2f823296f1d/886443520721.jpg/600x600bb.jpg", // London Calling - The Clash
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/f7/6d/7e/f76d7e80-d8e1-8c37-4bae-0e24c6e19929/00081227982867.rgb.jpg/600x600bb.jpg", // Suicide - First Album
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/18/a0/7f/18a07f1d-4f84-9f0d-6e7e-c06f4a0d6e09/mzi.cxqbquwg.jpg/600x600bb.jpg", // Raw Power - Iggy
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8d/9c/ea/8d9ceac6-41c3-aeea-2a1f-df77573cbfd6/781484094920.png/600x600bb.jpg", // Third - Big Star
  
  // Brian Eno / Roxy Music
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/b7/39/f5/b739f599-a321-9ddf-9691-6f888bd46f97/00602527874692.rgb.jpg/600x600bb.jpg", // Another Green World
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0e/96/6a/0e966a38-e4f6-9dc7-2736-4965d0007a9b/00602547566416.rgb.jpg/600x600bb.jpg", // Music for Airports
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/b8/b9/09/b8b9093b-00e9-41cc-ab12-804ac53492d5/781484059226.png/600x600bb.jpg", // For Your Pleasure - Roxy
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/66/70/b7/6670b72d-4b60-f809-c671-3049cc76ef9c/075597980929.jpg/600x600bb.jpg", // Electric Warrior - T. Rex
  
  // 90s Alt/Indie
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f9/7e/6b/f97e6b94-f307-ae7f-e94c-d74860a44350/887830016094.png/600x600bb.jpg", // Loveless - MBV
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/b4/59/cd/b459cd17-d4cb-6810-074f-2eef4f292430/mzi.obgacqgc.jpg/600x600bb.jpg", // Selected Ambient Works II - Aphex Twin
  "https://is1-ssl.mzstatic.com/image/thumb/Features125/v4/b5/4c/c2/b54cc20d-03f5-f2c4-4a0d-9b51ad65af89/dj.txuslqgv.jpg/600x600bb.jpg", // Music Has the Right - Boards of Canada
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/12/e3/5c/12e35c39-de5c-b501-3ef0-00f19fb3d513/56627.jpg/600x600bb.jpg", // Aeroplane Over the Sea - NMH
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/bd/50/60/bd506052-0cc6-97b0-ca9e-9f814f726c7e/744861003854.png/600x600bb.jpg", // Slanted & Enchanted - Pavement
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/6a/a8/a0/6aa8a024-b96c-2e80-c9e2-f91f9b7f8f57/744861003472.png/600x600bb.jpg", // Crooked Rain - Pavement
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/41/c9/d0/41c9d006-741d-b94e-09d7-cb02fc75cbc7/781484064824.png/600x600bb.jpg", // Bee Thousand - GBV
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/22/d4/3e/22d43e42-f2fa-eb99-7f14-93843ed7abee/744861026037.png/600x600bb.jpg", // Different Class - Pulp
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/da/cc/ca/dacccae4-4f00-f451-6051-46d04a7d5099/093624911791.jpg/600x600bb.jpg", // The Soft Bulletin - Flaming Lips
  
  // Radiohead
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/07/60/ba/0760ba0f-148c-b18f-d0ff-169ee96f3af5/634904078164.png/600x600bb.jpg", // OK Computer
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/bd/8e/13/bd8e1358-b367-a689-cb84-cebd0b067dc4/634904078263.png/600x600bb.jpg", // Kid A
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/600x600bb.jpg", // In Rainbows
  
  // 2000s Indie
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/79/1d/3c/791d3cfe-d1b0-67a9-acbd-559fd83b3401/075597966961.jpg/600x600bb.jpg", // Yankee Hotel Foxtrot - Wilco
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/7c/c4/e5/7cc4e501-6b09-b379-bb54-a40de4615aa3/22UM1IM33313.rgb.jpg/600x600bb.jpg", // Chutes Too Narrow - Shins
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/0e/cf/c9/0ecfc9cd-e26f-7e78-58e3-d3463b9c563a/603497863211.jpg/600x600bb.jpg", // Oh, Inverted World - Shins
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/68/69/8d/68698df4-e9f8-e57e-8dbe-a05c5bb2893e/634904055653.png/600x600bb.jpg", // Modern Vampires - Vampire Weekend
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f9/9f/ed/f99fed7a-3b13-3531-3db6-fac34e1d1c7c/196871790307.jpg/600x600bb.jpg", // Only God Was Above Us - Vampire Weekend
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/9a/70/e8/9a70e844-23d2-26d5-4dce-612e76da240c/5099964204352_1500x1500_300dpi.jpg/600x600bb.jpg", // This Is Happening - LCD
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/c8/93/80/c8938060-b785-3f40-5cc5-6464265f10d6/652637303865.png/600x600bb.jpg", // Halcyon Digest - Deerhunter
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/39/a5/8e/39a58eb6-b1c8-7aba-74fc-4c7606b6e315/Low_DoubleNegative_Cover_3000.jpg/600x600bb.jpg", // Double Negative - Low
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c5/4b/6a/c54b6a33-fdf0-c0b7-5ed3-f29aca3f8c9f/098787106060.jpg/600x600bb.jpg", // Hey What - Low
  
  // Hip-Hop Classics
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7c/58/b1/7c58b153-2525-d47f-ab7a-9c9fe6882826/888880400017.jpg/600x600bb.jpg", // 36 Chambers - Wu-Tang
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d5/70/48/d570486e-3a7f-5e5b-efc0-93893f84edb7/17UMGIM35040.rgb.jpg/600x600bb.jpg", // 3 Feet High - De La Soul
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/19/a5/c9/19a5c9c9-3693-1dc7-c174-48af46a46c26/886449176243.jpg/600x600bb.jpg", // Fear of a Black Planet - Public Enemy
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/de/19/70/de197024-6bac-f4e7-a9f2-d3a9f8ed2b5e/19UMGIM66296.rgb.jpg/600x600bb.jpg", // Liquid Swords - GZA
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2d/33/99/2d33992f-4550-269a-bab2-a2558996e5c3/816.jpg/600x600bb.jpg", // Madvillainy
  "https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/2b/8a/b8/2b8ab86d-c41b-5d55-49a3-95c429e51c18/826257015327_1_Sur_3000x3000_300.jpg/600x600bb.jpg", // MM..FOOD - MF DOOM
  
  // Modern Hip-Hop
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/36/86/ec/3686ec99-dec4-0a01-8b74-2d8a9a0263a7/12UMGIM52988.rgb.jpg/600x600bb.jpg", // good kid m.A.A.d city
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/0d/ae/61/0dae6140-d4af-d0df-eae0-3c92eb392a33/15UMGIM11922.rgb.jpg/600x600bb.jpg", // To Pimp a Butterfly
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/0c/06/05/0c060581-6242-6a2a-a677-20170f2cf8da/886447710180.jpg/600x600bb.jpg", // IGOR - Tyler
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/8e/94/53/8e9453ff-d7cd-0a3e-b951-77d82c2c2551/886445888430.jpg/600x600bb.jpg", // JEFFERY - Young Thug
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/17/a5/0e/17a50e55-e94b-c61f-d8a6-20df0748ca11/886446968438.jpg/600x600bb.jpg", // Bandana - Freddie Gibbs
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bc/3b/3c/bc3b3cfc-e9aa-d1e9-a80f-0e3068444c77/886446378367.jpg/600x600bb.jpg", // DAYTONA - Pusha T
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/ea/67/9d/ea679da9-11f2-6dc1-b7cc-e9a60ebcc1f5/22UMGIM39682.rgb.jpg/600x600bb.jpg", // It's Almost Dry - Pusha T
  
  // 2010s/2020s Alt
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/c6/5f/b9/c65fb9eb-da2f-89a9-b640-2fff1fc3a660/19UMGIM61350.rgb.jpg/600x600bb.jpg", // Norman F***ing Rockwell - Lana
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/02/60/5e/02605e45-a8e1-7d2e-2a49-5f58f79f8d60/5056167104889.jpg/600x600bb.jpg", // Ghosteen - Nick Cave
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/cd/a0/62/cda06285-b009-5420-423d-a4e2767329b7/075597993967.jpg/600x600bb.jpg", // Push the Sky Away - Nick Cave
  "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/63/c0/a4/63c0a4b7-d49b-d426-8e43-df70c693d3d7/4AD0006CD.jpg/600x600bb.jpg", // In a Poem Unlimited - U.S. Girls
  "https://is1-ssl.mzstatic.com/image/thumb/Music5/v4/7e/cb/0d/7ecb0d2f-3662-65d6-e949-2f9e699974b5/075597954432.jpg/600x600bb.jpg", // Metamodern Sounds - Sturgill
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/9a/9a/1c/9a9a1c46-ea11-6e2d-0a8e-569af17daa61/075597896954.jpg/600x600bb.jpg", // Lost in the Dream - War on Drugs
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/a8/fe/8c/a8fe8c8c-4c77-a29a-2310-2623b618c5ce/196871169394.jpg/600x600bb.jpg", // A Deeper Understanding - War on Drugs
  
  // More classics to fill out
  "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/3e/93/59/3e9359d0-d598-cc28-a19b-b634befb782f/196871169462.jpg/600x600bb.jpg", // 69 Love Songs - Magnetic Fields
  "https://is1-ssl.mzstatic.com/image/thumb/Features4/v4/44/4d/06/444d06b6-40e3-28c1-c72c-bd04f2b7570d/dj.tjsdovht.jpg/600x600bb.jpg", // Birth of the Cool - Miles Davis
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/20/4b/93/204b9390-42cb-c42f-cf95-1c059edbef3d/25UM1IM86719.rgb.jpg/600x600bb.jpg", // Satan Is Real - Louvin Brothers
  "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/55/71/6c/55716cc7-aeb8-5b2d-f4f1-e8e6022e625e/781484068020.png/600x600bb.jpg", // Oar - Skip Spence
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/28/84/94/288494f3-d368-3e57-d9c6-26307263ed04/191401215374.png/600x600bb.jpg", // Townes Van Zandt
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/c1/cc/99/c1cc9932-d90e-8204-6153-2404e35c871e/artwork.jpg/600x600bb.jpg", // Doc at the Radar Station - Beefheart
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

// Create shuffled grid - repeat covers to fill
const shuffledCovers = seededShuffle(albumCovers, 42);
const gridCovers: string[] = [];
for (let i = 0; i < totalCells; i++) {
  gridCovers.push(shuffledCovers[i % shuffledCovers.length]);
}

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