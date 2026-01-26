import { useEffect, useState } from "react";

/**
 * Extracts a dominant color from an image URL.
 * Returns a very light tint (for backgrounds) and a slightly stronger tint (for hovers).
 */
export const useAlbumColor = (imageUrl: string | undefined) => {
  const [colors, setColors] = useState<{
    bgTint: string;
    hoverTint: string;
  } | null>(null);

  useEffect(() => {
    if (!imageUrl) {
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

        const imageData = ctx.getImageData(0, 0, size, size);
        const data = imageData.data;

        // Calculate average color, weighted toward center
        let r = 0, g = 0, b = 0, count = 0;
        const centerX = size / 2;
        const centerY = size / 2;

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const i = (y * size + x) * 4;
            // Weight pixels closer to center more heavily
            const dist = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
            const weight = 1 - (dist / (size * 0.7));
            if (weight > 0) {
              r += data[i] * weight;
              g += data[i + 1] * weight;
              b += data[i + 2] * weight;
              count += weight;
            }
          }
        }

        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);

        // Convert to HSL for easier lightness adjustment
        const rNorm = r / 255;
        const gNorm = g / 255;
        const bNorm = b / 255;
        const max = Math.max(rNorm, gNorm, bNorm);
        const min = Math.min(rNorm, gNorm, bNorm);
        let h = 0;
        let s = 0;
        const l = (max + min) / 2;

        if (max !== min) {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) {
            case rNorm:
              h = ((gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0)) / 6;
              break;
            case gNorm:
              h = ((bNorm - rNorm) / d + 2) / 6;
              break;
            case bNorm:
              h = ((rNorm - gNorm) / d + 4) / 6;
              break;
          }
        }

        const hDeg = Math.round(h * 360);
        const sPct = Math.round(s * 100);

        // Very light background tint (95% lightness, reduced saturation)
        const bgTint = `hsl(${hDeg}, ${Math.min(sPct, 40)}%, 95%)`;
        // Slightly stronger hover tint (90% lightness)
        const hoverTint = `hsl(${hDeg}, ${Math.min(sPct, 50)}%, 90%)`;

        setColors({ bgTint, hoverTint });
      } catch (e) {
        // CORS or other error - fail silently
        setColors(null);
      }
    };

    img.onerror = () => {
      setColors(null);
    };

    img.src = imageUrl;
  }, [imageUrl]);

  return colors;
};
