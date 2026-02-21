import { supabase } from "@/integrations/supabase/client";
import { generateClientArtistSlug } from "./album-utils";

/**
 * Resolves an artist by URL slug when it doesn't exist in the database.
 * Converts the slug back to a search query, searches Apple Music, and if a
 * matching artist is found, creates it in the DB.
 */
export async function resolveArtistBySlug(
  slug: string
): Promise<{ slug: string; appleMusicId: string; name: string } | null> {
  const searchTerm = slug.replace(/-/g, " ");

  try {
    const { searchAppleCatalog } = await import("@/lib/apple-music");
    const { artists } = await searchAppleCatalog(searchTerm);

    if (!artists || artists.length === 0) return null;

    const match = artists.find(
      (a) => generateClientArtistSlug(a.name) === slug
    );
    if (!match) return null;

    // Check if already exists by apple_music_id (race condition guard)
    const { data: existing } = await supabase
      .from("artists")
      .select("slug, name")
      .eq("apple_music_id", match.artistId)
      .maybeSingle();

    if (existing) {
      return { slug: existing.slug, appleMusicId: match.artistId, name: existing.name };
    }

    const { data: generatedSlug } = await supabase.rpc("generate_artist_slug", {
      artist_name: match.name,
    });

    const { data, error } = await supabase
      .from("artists")
      .insert({
        apple_music_id: match.artistId,
        name: match.name,
        slug: generatedSlug || "",
      })
      .select("slug, name")
      .single();

    if (error) {
      // Race: another tab may have inserted
      const { data: raced } = await supabase
        .from("artists")
        .select("slug, name")
        .eq("apple_music_id", match.artistId)
        .maybeSingle();
      if (raced) return { slug: raced.slug, appleMusicId: match.artistId, name: raced.name };
      throw error;
    }

    return data ? { slug: data.slug, appleMusicId: match.artistId, name: data.name } : null;
  } catch (error) {
    console.error("Error resolving artist by slug:", error);
    return null;
  }
}
