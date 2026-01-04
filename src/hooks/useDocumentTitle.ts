import { useEffect } from "react";

const BASE_TITLE = "Sleeves";

/**
 * Sets the document title, appending the base app name.
 * Pass null or empty string to reset to just "Sleeves".
 * 
 * @param title - The page-specific title (e.g., "Album Title by Artist")
 */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (title) {
      document.title = `${title} – ${BASE_TITLE}`;
    } else {
      document.title = BASE_TITLE;
    }

    // Reset to base title on unmount
    return () => {
      document.title = BASE_TITLE;
    };
  }, [title]);
}
