import * as React from "react";
import { Disc3 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ListCardProps extends React.HTMLAttributes<HTMLDivElement> {
  id: string;
  title: string;
  artworkUrl?: string | null;
  albumCount?: number;
  ownerUsername?: string;
  onClick?: () => void;
}

const ListCard = React.forwardRef<HTMLDivElement, ListCardProps>(
  ({ id, title, artworkUrl, albumCount = 0, ownerUsername, onClick, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        onClick={onClick}
        className={cn(
          "border border-border -mr-[1px] -mb-[1px] cursor-pointer hover:bg-accent transition-colors py-4 px-3 md:py-16 md:px-10",
          className
        )}
        {...props}
      >
        <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <Disc3 size={48} strokeWidth={1.5} />
            </div>
          )}
        </div>
        <div className="space-y-1 text-center">
          <p className="text-sm md:text-base font-medium truncate">{title}</p>
          <p className="text-xs md:text-sm text-muted-foreground">
            {albumCount} {albumCount === 1 ? "album" : "albums"}
          </p>
          {ownerUsername && (
            <p className="text-xs md:text-sm text-muted-foreground truncate">by {ownerUsername}</p>
          )}
        </div>
      </div>
    );
  }
);
ListCard.displayName = "ListCard";

export default ListCard;
