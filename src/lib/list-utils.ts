import { supabase } from "@/integrations/supabase/client";

interface ListWithDetails {
  id: string;
  artwork_url: string | null;
  album_count: number;
}

/**
 * Fetches artwork URLs and album counts for multiple lists in batched queries
 * instead of N+1 per-list queries.
 * 
 * @param listIds - Array of list IDs to fetch details for
 * @returns Map of list ID to { artwork_url, album_count }
 */
export async function fetchListDetails(listIds: string[]): Promise<Map<string, ListWithDetails>> {
  if (listIds.length === 0) {
    return new Map();
  }

  // Batch query: Get first item (by position) for each list along with album artwork
  // We fetch all first-position items in one query
  const { data: firstItems } = await supabase
    .from("list_items")
    .select("list_id, position, albums(artwork_url)")
    .in("list_id", listIds)
    .order("position", { ascending: true });

  // Batch query: Get counts for all lists in one query
  const { data: countData } = await supabase
    .from("list_items")
    .select("list_id")
    .in("list_id", listIds);

  // Process first items - get the one with lowest position per list
  const artworkByListId = new Map<string, string | null>();
  if (firstItems) {
    // Group by list_id and take the first (lowest position) item
    const lowestPositionByList = new Map<string, { position: number; artwork_url: string | null }>();
    
    for (const item of firstItems) {
      const existing = lowestPositionByList.get(item.list_id);
      const artworkUrl = (item.albums as any)?.artwork_url || null;
      
      if (!existing || item.position < existing.position) {
        lowestPositionByList.set(item.list_id, {
          position: item.position,
          artwork_url: artworkUrl,
        });
      }
    }
    
    for (const [listId, data] of lowestPositionByList) {
      artworkByListId.set(listId, data.artwork_url);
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
    result.set(listId, {
      id: listId,
      artwork_url: artworkByListId.get(listId) || null,
      album_count: countByListId.get(listId) || 0,
    });
  }

  return result;
}
