import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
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
  openAlbumBySlug: (slug: string) => void;
  closeAlbum: () => void;
  isOpen: boolean;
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
  const navigate = useNavigate();
  const location = useLocation();
  const [currentAlbum, setCurrentAlbum] = useState<Album | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [previousPath, setPreviousPath] = useState<string | null>(null);

  // Check if current URL is an album URL and open modal
  useEffect(() => {
    const match = location.pathname.match(/^\/album\/(.+)$/);
    if (match && !isOpen) {
      const slug = match[1];
      // Store the referrer path if we came from somewhere else
      if (!previousPath && document.referrer) {
        try {
          const referrerUrl = new URL(document.referrer);
          if (referrerUrl.origin === window.location.origin) {
            setPreviousPath(referrerUrl.pathname + referrerUrl.search);
          }
        } catch {
          // Invalid referrer URL
        }
      }
      openAlbumBySlug(slug);
    }
  }, [location.pathname]);

  const openAlbum = useCallback((album: Album) => {
    setPreviousPath(location.pathname + location.search);
    setCurrentAlbum(album);
    setIsOpen(true);
    // Update URL without full navigation
    window.history.pushState({}, "", `/album/${album.slug}`);
  }, [location.pathname, location.search]);

  const openAlbumBySlug = useCallback(async (slug: string) => {
    // Fetch album data from database
    const { data: album } = await supabase
      .from("albums")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (album) {
      setCurrentAlbum(album as Album);
      setIsOpen(true);
    }
  }, []);

  const closeAlbum = useCallback(() => {
    setIsOpen(false);
    // Navigate back to previous page or feed
    if (previousPath) {
      navigate(previousPath, { replace: true });
    } else {
      navigate("/feed", { replace: true });
    }
    // Clear album after animation
    setTimeout(() => {
      setCurrentAlbum(null);
      setPreviousPath(null);
    }, 300);
  }, [navigate, previousPath]);

  // Handle browser back button
  useEffect(() => {
    const handlePopState = () => {
      if (isOpen) {
        setIsOpen(false);
        setCurrentAlbum(null);
        setPreviousPath(null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isOpen]);

  return (
    <AlbumModalContext.Provider value={{ openAlbum, openAlbumBySlug, closeAlbum, isOpen }}>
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
