import { supabase } from "@/integrations/supabase/client";

/** Number of days a "current" status remains active before being treated as expired. */
export const CURRENTS_EXPIRY_DAYS = 14;

/** ISO timestamp for the cutoff: statuses created before this are considered expired. */
export function currentsCutoffISO(): string {
  return new Date(Date.now() - CURRENTS_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

/** Returns true if a "current" status row's created_at is older than the expiry window. */
export function isCurrentExpired(createdAt: string | null | undefined): boolean {
  if (!createdAt) return false;
  return new Date(createdAt).getTime() < Date.now() - CURRENTS_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Shared utility for toggling album statuses (favorite/current).
 * Handles insert/delete from the `statuses` table and logs an activity on add.
 *
 * For "current": adds always delete any existing row first so the timestamp
 * refreshes — this also handles the case where a stale (expired) row exists
 * which the UI treats as "not current" but which would otherwise conflict with
 * the (user_id, album_id, type) unique constraint.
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
    // For "current", clear any stale row first so created_at refreshes
    // and we don't trip the unique constraint when an expired row lingers.
    if (type === "current") {
      await supabase
        .from("statuses")
        .delete()
        .eq("user_id", userId)
        .eq("album_id", albumId)
        .eq("type", "current");
    }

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
