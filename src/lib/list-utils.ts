import { supabase } from "@/integrations/supabase/client";

interface ListWithDetails {
  id: string;
  artwork_url: string | null;
  artwork_stack: string[]; // Top 3 artwork URLs for stacked display
  album_count: number;
}

/**
 * Fetches artwork URLs and album counts for multiple lists in batched queries
 * instead of N+1 per-list queries.
 * 
 * @param listIds - Array of list IDs to fetch details for
 * @returns Map of list ID to { artwork_url, artwork_stack, album_count }
 */
export async function fetchListDetails(listIds: string[]): Promise<Map<string, ListWithDetails>> {
  if (listIds.length === 0) {
    return new Map();
  }

  // Batch query: Get first 3 items (by position) for each list along with album artwork
  const { data: topItems } = await supabase
    .from("list_items")
    .select("list_id, position, albums(artwork_url)")
    .in("list_id", listIds)
    .order("position", { ascending: true });

  // Batch query: Get counts for all lists in one query
  const { data: countData } = await supabase
    .from("list_items")
    .select("list_id")
    .in("list_id", listIds);

  // Process items - get the top 3 (lowest position) items per list
  const artworkStackByListId = new Map<string, string[]>();
  if (topItems) {
    // Group by list_id
    const itemsByList = new Map<string, { position: number; artwork_url: string | null }[]>();
    
    for (const item of topItems) {
      const artworkUrl = (item.albums as any)?.artwork_url || null;
      if (!itemsByList.has(item.list_id)) {
        itemsByList.set(item.list_id, []);
      }
      itemsByList.get(item.list_id)!.push({
        position: item.position,
        artwork_url: artworkUrl,
      });
    }
    
    // Sort by position and take top 3 for each list
    for (const [listId, items] of itemsByList) {
      items.sort((a, b) => a.position - b.position);
      const topArtworks = items
        .slice(0, 3)
        .map(item => item.artwork_url)
        .filter((url): url is string => url !== null);
      artworkStackByListId.set(listId, topArtworks);
    }
  }

  // Process counts
  const countByListId = new Map<string, number>();
  if (countData) {
    for (const item of countData) {
      countByListId.set(item.list_id, (countByListId.get(item.list_id) || 0) + 1);
    }
  }

  // Build result map
  const result = new Map<string, ListWithDetails>();
  for (const listId of listIds) {
    const stack = artworkStackByListId.get(listId) || [];
    result.set(listId, {
      id: listId,
      artwork_url: stack[0] || null,
      artwork_stack: stack,
      album_count: countByListId.get(listId) || 0,
    });
  }

  return result;
}
