import { useState, useEffect } from "react";

interface AlbumColors {
  primary: string;
  secondary: string;
  isLight: boolean;
}

/**
 * Extracts dominant colors from an album artwork URL.
 * Uses canvas to sample pixels and calculate average colors.
 */
export function useAlbumColors(artworkUrl: string | null | undefined): AlbumColors | null {
  const [colors, setColors] = useState<AlbumColors | null>(null);

  useEffect(() => {
    if (!artworkUrl) {
      setColors(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Sample a small version for performance
        const size = 50;
        canvas.width = size;
        canvas.height = size;
        ctx.drawImage(img, 0, 0, size, size);

        const imageData = ctx.getImageData(0, 0, size, size).data;
        
        // Sample colors from different regions
        let r = 0, g = 0, b = 0;
        let r2 = 0, g2 = 0, b2 = 0;
        let count = 0;
        let count2 = 0;

        for (let i = 0; i < imageData.length; i += 4) {
          const x = (i / 4) % size;
          const y = Math.floor((i / 4) / size);
          
          // Top half for primary color
          if (y < size / 2) {
            r += imageData[i];
            g += imageData[i + 1];
            b += imageData[i + 2];
            count++;
          } else {
            // Bottom half for secondary
            r2 += imageData[i];
            g2 += imageData[i + 1];
            b2 += imageData[i + 2];
            count2++;
          }
        }

        const primary = {
          r: Math.round(r / count),
          g: Math.round(g / count),
          b: Math.round(b / count),
        };

        const secondary = {
          r: Math.round(r2 / count2),
          g: Math.round(g2 / count2),
          b: Math.round(b2 / count2),
        };

        // Calculate luminance to determine if the color is light or dark
        const luminance = (0.299 * primary.r + 0.587 * primary.g + 0.114 * primary.b) / 255;

        setColors({
          primary: `${primary.r}, ${primary.g}, ${primary.b}`,
          secondary: `${secondary.r}, ${secondary.g}, ${secondary.b}`,
          isLight: luminance > 0.5,
        });
      } catch (e) {
        // CORS or other errors - fail silently
        setColors(null);
      }
    };

    img.onerror = () => {
      setColors(null);
    };

    img.src = artworkUrl;
  }, [artworkUrl]);

  return colors;
}
