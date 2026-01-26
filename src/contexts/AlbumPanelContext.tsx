import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { useSearchParams } from "react-router-dom";

interface AlbumPanelContextType {
  isOpen: boolean;
  albumSlug: string | null;
  openAlbum: (slug: string) => void;
  closeAlbum: () => void;
}

const AlbumPanelContext = createContext<AlbumPanelContextType | null>(null);

export const useAlbumPanel = () => {
  const context = useContext(AlbumPanelContext);
  if (!context) {
    throw new Error("useAlbumPanel must be used within AlbumPanelProvider");
  }
  return context;
};

interface AlbumPanelProviderProps {
  children: ReactNode;
}

export const AlbumPanelProvider = ({ children }: AlbumPanelProviderProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const albumSlug = searchParams.get("album");
  const isOpen = !!albumSlug;

  const openAlbum = useCallback((slug: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set("album", slug);
      return next;
    });
  }, [setSearchParams]);

  const closeAlbum = useCallback(() => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete("album");
      return next;
    });
  }, [setSearchParams]);

  return (
    <AlbumPanelContext.Provider value={{ isOpen, albumSlug, openAlbum, closeAlbum }}>
      {children}
    </AlbumPanelContext.Provider>
  );
};
