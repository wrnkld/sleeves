import { supabase } from "@/integrations/supabase/client";

/**
 * Shared utility for toggling album statuses (favorite/current).
 * Handles insert/delete from the `statuses` table and logs an activity on add.
 *
 * @returns The new value of the status (inverse of `currentValue`).
 */
export async function toggleStatus(
  userId: string,
  albumId: string,
  type: "favorite" | "current",
  currentValue: boolean
): Promise<boolean> {
  if (currentValue) {
    const { error } = await supabase
      .from("statuses")
      .delete()
      .eq("user_id", userId)
      .eq("album_id", albumId)
      .eq("type", type);

    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("statuses")
      .insert({ user_id: userId, album_id: albumId, type });

    if (error) throw error;

    // Log activity only on add
    await supabase.from("activities").insert({
      user_id: userId,
      album_id: albumId,
      type,
    });
  }

  return !currentValue;
}
