import { Music } from "lucide-react";
import AlbumCardActions from "@/components/AlbumCardActions";
import { ContextMenuTrigger } from "@/components/ui/context-menu";

interface AlbumCardProps {
  id: string;
  title: string;
  artistName: string;
  year?: number;
  coverUrl?: string;
  onClick?: () => void;
  showActions?: boolean;
  onActionComplete?: () => void;
  currentListId?: string;
  isListOwner?: boolean;
  /** For search results: pass Apple Music metadata so album can be created in DB on action */
  isAppleMusicId?: boolean;
}

const AlbumCard = ({ id, title, artistName, year, coverUrl, onClick, showActions = true, onActionComplete, currentListId, isListOwner, isAppleMusicId }: AlbumCardProps) => {
  const cardContent = (
    <div 
      className="group relative cursor-pointer hover:bg-accent transition-colors duration-300 ease-in-out overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
      onClick={onClick}
    >
      <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt={`${title} by ${artistName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Music size={48} />
          </div>
        )}
      </div>
      <div className="space-y-1 text-center">
        <p className="text-xs md:text-sm text-muted-foreground truncate">{artistName}</p>
        <p className="text-sm md:text-base font-medium truncate">{title}</p>
        <p className="text-xs md:text-sm text-muted-foreground">{year || '—'}</p>
      </div>
    </div>
  );

  if (!showActions) {
    return cardContent;
  }

  const albumMeta = isAppleMusicId ? {
    appleId: id,
    artistName,
    albumTitle: title,
    year,
    artworkUrl: coverUrl,
  } : undefined;

  return (
    <AlbumCardActions 
      albumId={id} 
      onActionComplete={onActionComplete} 
      currentListId={currentListId} 
      isListOwner={isListOwner}
      albumMeta={albumMeta}
    >
      <ContextMenuTrigger asChild>
        {cardContent}
      </ContextMenuTrigger>
    </AlbumCardActions>
  );
};

export default AlbumCard;