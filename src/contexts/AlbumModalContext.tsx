import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import AlbumDetailModal from "@/components/AlbumDetailModal";

interface Album {
  id: string;
  album_title: string;
  artist_name: string;
  year?: number;
  artwork_url?: string;
  apple_music_id: string;
  slug: string;
}

interface AlbumModalContextType {
  openAlbum: (album: Album) => void;
  closeAlbum: () => void;
}

const AlbumModalContext = createContext<AlbumModalContextType | null>(null);

export function useAlbumModal() {
  const context = useContext(AlbumModalContext);
  if (!context) {
    throw new Error("useAlbumModal must be used within AlbumModalProvider");
  }
  return context;
}

interface AlbumModalProviderProps {
  children: ReactNode;
}

export function AlbumModalProvider({ children }: AlbumModalProviderProps) {
  const [currentAlbum, setCurrentAlbum] = useState<Album | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openAlbum = useCallback((album: Album) => {
    setCurrentAlbum(album);
    setIsOpen(true);
  }, []);

  const closeAlbum = useCallback(() => {
    setIsOpen(false);
    // Don't clear album immediately to allow close animation
    setTimeout(() => setCurrentAlbum(null), 300);
  }, []);

  return (
    <AlbumModalContext.Provider value={{ openAlbum, closeAlbum }}>
      {children}
      <AlbumDetailModal
        album={currentAlbum}
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) closeAlbum();
        }}
      />
    </AlbumModalContext.Provider>
  );
}
