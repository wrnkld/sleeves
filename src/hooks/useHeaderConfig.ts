import { useEffect, ReactNode } from "react";
import { useHeader } from "@/contexts/HeaderContext";

/**
 * Hook for pages to set header title and actions.
 * Automatically clears on unmount.
 */
export const useHeaderConfig = (title: string, actions?: ReactNode) => {
  const { setPageTitle, setActions } = useHeader();

  useEffect(() => {
    setPageTitle(title);
    return () => setPageTitle("");
  }, [title, setPageTitle]);

  useEffect(() => {
    setActions(actions);
    return () => setActions(null);
  }, [actions, setActions]);
};
