import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useAlbumPanel } from "@/contexts/AlbumPanelContext";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

// Import the album content component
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

  if (!isOpen || !albumSlug) return null;

  return (
    <div
      className={cn(
        "fixed inset-y-0 right-0 z-40 bg-background border-l border-border flex flex-col transition-transform duration-300 ease-out",
        isMobile ? "w-full" : "w-[480px]",
        mounted ? "translate-x-0" : "translate-x-full"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <span className="text-sm font-medium text-muted-foreground">Album</span>
        <Button
          variant="ghost"
          size="icon"
          onClick={closeAlbum}
          className="h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <AlbumContent slug={albumSlug} />
      </ScrollArea>
    </div>
  );
};

export default AlbumPanel;
