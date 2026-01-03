import { useEffect, useRef, useState } from "react";

type Options = {
  /** Wait this long before showing a loader to avoid flicker on fast requests. */
  delayMs?: number;
  /** Once shown, keep it visible at least this long to avoid rapid on/off flashes. */
  minVisibleMs?: number;
};

/**
 * Turns a noisy boolean loading flag into a stable UI signal.
 * - Delays showing the loader (prevents flashes)
 * - Enforces minimum visible duration (prevents blink)
 */
export function useStableLoading(isLoading: boolean, options: Options = {}) {
  const { delayMs = 150, minVisibleMs = 250 } = options;

  const [visible, setVisible] = useState(false);

  const showTimeoutRef = useRef<number | null>(null);
  const hideTimeoutRef = useRef<number | null>(null);
  const shownAtRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (showTimeoutRef.current) {
        window.clearTimeout(showTimeoutRef.current);
        showTimeoutRef.current = null;
      }
      if (hideTimeoutRef.current) {
        window.clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }
    };

    if (isLoading) {
      // Cancel any pending hide.
      if (hideTimeoutRef.current) {
        window.clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }

      if (!visible) {
        // Delay showing to avoid flicker.
        if (showTimeoutRef.current) {
          window.clearTimeout(showTimeoutRef.current);
        }
        showTimeoutRef.current = window.setTimeout(() => {
          shownAtRef.current = Date.now();
          setVisible(true);
          showTimeoutRef.current = null;
        }, delayMs);
      }

      return clearTimers;
    }

    // Not loading.
    if (showTimeoutRef.current) {
      window.clearTimeout(showTimeoutRef.current);
      showTimeoutRef.current = null;
    }

    if (!visible) return;

    const shownAt = shownAtRef.current;
    const elapsed = shownAt ? Date.now() - shownAt : minVisibleMs;

    if (elapsed >= minVisibleMs) {
      setVisible(false);
      shownAtRef.current = null;
      return;
    }

    hideTimeoutRef.current = window.setTimeout(() => {
      setVisible(false);
      shownAtRef.current = null;
      hideTimeoutRef.current = null;
    }, minVisibleMs - elapsed);

    return clearTimers;
  }, [delayMs, isLoading, minVisibleMs, visible]);

  return visible;
}
