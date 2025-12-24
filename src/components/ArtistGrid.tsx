import { Music, Mic2 } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

interface Artist {
  id: string;
  name: string;
  genre?: string;
  albumCount?: number;
  artworkUrl?: string;
}

interface ArtistGridProps {
  artists: Artist[];
  onArtistClick?: (artistId: string) => void;
}

const ArtistGrid = ({ artists, onArtistClick }: ArtistGridProps) => {
  if (artists.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        No artists found.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0">
      {artists.map((artist) => (
        <ContextMenu key={artist.id}>
          <ContextMenuTrigger>
            <div
              className="cursor-pointer hover:bg-accent transition-colors overflow-hidden rounded-none border border-border -mr-[1px] -mb-[1px] py-4 px-3 md:py-16 md:px-10 shadow-none"
              onClick={() => onArtistClick?.(artist.id)}
            >
              <div className="aspect-square bg-muted mx-auto mb-3 md:max-w-40">
                {artist.artworkUrl ? (
                  <img 
                    src={artist.artworkUrl} 
                    alt={`${artist.name} artist artwork`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Music size={48} />
                  </div>
                )}
              </div>
              <div className="space-y-1 text-center">
                <p className="text-xs md:text-sm text-muted-foreground truncate">{artist.genre || '—'}</p>
                <p className="text-sm md:text-base font-medium truncate">{artist.name}</p>
                <p className="text-xs md:text-sm text-muted-foreground">
                  {artist.albumCount == null
                    ? "Album count —"
                    : `${artist.albumCount} ${artist.albumCount === 1 ? "album" : "albums"}`}
                </p>
              </div>
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent className="w-48">
            <ContextMenuItem
              onClick={() => onArtistClick?.(artist.id)}
              className="cursor-pointer flex items-center"
            >
              <Mic2 className="h-4 w-4 mr-2" />
              View artist
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      ))}
    </div>
  );
};

export default ArtistGrid;
