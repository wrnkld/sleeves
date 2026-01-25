import { Disc } from "lucide-react";

interface ListCardProps {
  id: string;
  title: string;
  artworkUrl?: string | null;
  artworkStack?: string[]; // Top 3 artwork URLs for stacked display
  albumCount?: number;
  ownerUsername?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const ListCard = ({ id, title, artworkUrl, artworkStack = [], albumCount = 0, ownerUsername, href, onClick }: ListCardProps) => {
  const handleClick = (e: React.MouseEvent) => {
    if ((e as any).metaKey || (e as any).ctrlKey) return;
    e.preventDefault();
    onClick?.(e);
  };

  // Use artworkStack if provided, otherwise fall back to single artworkUrl
  const stack = artworkStack.length > 0 ? artworkStack : (artworkUrl ? [artworkUrl] : []);
  const [first, second, third] = stack;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick(e as unknown as React.MouseEvent);
        }
      }}
      className="group relative cursor-pointer hover:bg-foreground/10 transition-colors duration-300 ease-in-out"
    >
      {/* Force square aspect ratio */}
      <div className="w-full pb-[100%] relative">
        {/* Absolutely positioned content to fill the square */}
        <div className="absolute inset-0 flex items-center justify-center p-[16%]">
          {/* Stacked artwork container */}
          <div className="relative w-full h-full">
            {/* Third album (bottom of stack) - offset right and down */}
            {third && (
              <img
                src={third}
                alt=""
                className="absolute w-full h-full object-cover shadow-[0_4px_20px_rgba(0,0,0,0.2)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)]"
                style={{ 
                  transform: 'translate(8%, 8%)',
                  zIndex: 1,
                }}
              />
            )}
            
            {/* Second album (middle of stack) - offset slightly */}
            {second && (
              <img
                src={second}
                alt=""
                className="absolute w-full h-full object-cover shadow-[0_6px_25px_rgba(0,0,0,0.22)] dark:shadow-[0_6px_25px_rgba(0,0,0,0.45)]"
                style={{ 
                  transform: 'translate(4%, 4%)',
                  zIndex: 2,
                }}
              />
            )}
            
            {/* First album (top of stack) - centered */}
            {first ? (
              <img
                src={first}
                alt={title}
                className="absolute w-full h-full object-cover shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
                style={{ zIndex: 3 }}
              />
            ) : (
              <div 
                className="absolute w-full h-full flex items-center justify-center bg-background text-muted-foreground shadow-[0_8px_30px_rgba(0,0,0,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
                style={{ zIndex: 3 }}
              >
                <Disc size={48} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListCard;
