import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useAlbumPanel } from "@/contexts/AlbumPanelContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import AlbumContent from "@/components/AlbumContent";

const AlbumPanel = () => {
  const { isOpen, albumSlug, closeAlbum } = useAlbumPanel();
  const isMobile = useIsMobile();
  const [mounted, setMounted] = useState(false);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        closeAlbum();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, closeAlbum]);

  // Animate in
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => setMounted(true));
    } else {
      setMounted(false);
    }
  }, [isOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen || !albumSlug) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/50 transition-opacity duration-300",
          mounted ? "opacity-100" : "opacity-0"
        )}
        onClick={closeAlbum}
      />

      {/* Modal */}
      <div
        className={cn(
          "fixed inset-4 md:inset-8 lg:inset-12 z-50 bg-background rounded-lg overflow-hidden shadow-2xl transition-all duration-300",
          mounted ? "opacity-100 scale-100" : "opacity-0 scale-95"
        )}
      >
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={closeAlbum}
          className="absolute top-4 right-4 z-10 h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
        >
          <X className="h-4 w-4" />
        </Button>

        <AlbumContent slug={albumSlug} />
      </div>
    </>
  );
};

export default AlbumPanel;
