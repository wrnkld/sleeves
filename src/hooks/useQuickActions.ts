import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface QuickActionsState {
  isFavorite: boolean;
  isCurrent: boolean;
  isWant: boolean;
}

export function useQuickActions(albumId: string | null, userId: string | null) {
  const [state, setState] = useState<QuickActionsState>({
    isFavorite: false,
    isCurrent: false,
    isWant: false,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!albumId || !userId) {
      setState({ isFavorite: false, isCurrent: false, isWant: false });
      return;
    }

    const loadStatuses = async () => {
      const { data } = await supabase
        .from("statuses")
        .select("type")
        .eq("album_id", albumId)
        .eq("user_id", userId);

      if (data) {
        setState({
          isFavorite: data.some((s) => s.type === "favorite"),
          isCurrent: data.some((s) => s.type === "current"),
          isWant: data.some((s) => s.type === "want"),
        });
      }
    };

    loadStatuses();
  }, [albumId, userId]);

  const toggleStatus = async (type: "favorite" | "current" | "want") => {
    if (!albumId || !userId) {
      toast.error("Please sign in");
      return;
    }

    setLoading(true);
    const key = type === "favorite" ? "isFavorite" : type === "current" ? "isCurrent" : "isWant";
    const isActive = state[key];

    try {
      if (isActive) {
        await supabase
          .from("statuses")
          .delete()
          .eq("user_id", userId)
          .eq("album_id", albumId)
          .eq("type", type);

        setState((prev) => ({ ...prev, [key]: false }));
        const label = type === "favorite" ? "favorites" : "current";
        toast.success(`Removed from ${label}`);
      } else {
        await supabase.from("statuses").insert({
          user_id: userId,
          album_id: albumId,
          type,
        });

        await supabase.from("activities").insert({
          user_id: userId,
          type,
          album_id: albumId,
        });

        setState((prev) => ({ ...prev, [key]: true }));
        const label = type === "favorite" ? "favorites" : "current";
        toast.success(`Added to ${label}`);
      }
    } catch (error) {
      console.error(`Error toggling ${type}:`, error);
      toast.error("Could not update");
    } finally {
      setLoading(false);
    }
  };

  return {
    ...state,
    loading,
    toggleFavorite: () => toggleStatus("favorite"),
    toggleCurrent: () => toggleStatus("current"),
    toggleWant: () => toggleStatus("want"),
  };
}
