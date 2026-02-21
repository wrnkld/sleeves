import { supabase } from "@/integrations/supabase/client";

interface ListWithDetails {
  id: string;
  artwork_url: string | null;
  album_count: number;
}

/**
 * Fetches artwork URLs and album counts for multiple lists in a single query.
 */
export async function fetchListDetails(listIds: string[]): Promise<Map<string, ListWithDetails>> {
  if (listIds.length === 0) return new Map();

  // Single query – fetch all list_items for the given lists
  const { data: items } = await supabase
    .from("list_items")
    .select("list_id, position, albums(artwork_url)")
    .in("list_id", listIds)
    .order("position", { ascending: true });

  const result = new Map<string, ListWithDetails>();

  // Initialise all requested lists so callers always get a result
  for (const id of listIds) {
    result.set(id, { id, artwork_url: null, album_count: 0 });
  }

  if (!items) return result;

  // Single pass: count items and track lowest-position artwork per list
  const lowestPosition = new Map<string, number>();

  for (const item of items) {
    const entry = result.get(item.list_id)!;
    entry.album_count += 1;

    const album = item.albums as { artwork_url: string | null } | null;
    const artworkUrl = album?.artwork_url || null;
    const prev = lowestPosition.get(item.list_id);
    if (prev === undefined || item.position < prev) {
      lowestPosition.set(item.list_id, item.position);
      entry.artwork_url = artworkUrl;
    }
  }

  return result;
}
