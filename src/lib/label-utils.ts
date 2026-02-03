import { supabase } from "@/integrations/supabase/client";

/**
 * Generate a client-side slug for a label (for href purposes).
 */
export function generateClientLabelSlug(labelName: string): string {
  return labelName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 100);
}

/**
 * Ensures a label exists in the database and returns its slug.
 * Creates the label if it doesn't exist.
 */
export async function ensureLabelExists(labelName: string): Promise<string> {
  // Check if label already exists
  const { data: existing } = await supabase
    .from("labels")
    .select("slug")
    .eq("name", labelName)
    .maybeSingle();

  if (existing?.slug) return existing.slug;

  // Generate slug using database function
  const { data: slug } = await supabase.rpc('generate_label_slug', {
    label_name: labelName
  });

  // Insert new label
  const { data, error } = await supabase
    .from("labels")
    .insert({
      name: labelName,
      slug: slug || generateClientLabelSlug(labelName),
    })
    .select("slug")
    .single();

  // If we raced another insert, fetch the existing slug
  if (error) {
    const { data: raced } = await supabase
      .from("labels")
      .select("slug")
      .eq("name", labelName)
      .maybeSingle();

    if (raced?.slug) return raced.slug;
    // Fall back to client-side slug if all else fails
    return generateClientLabelSlug(labelName);
  }

  return data?.slug || generateClientLabelSlug(labelName);
}

/**
 * Updates an album's record_label field in the database.
 */
/**
 * Updates an album's record_label field in the database.
 * Returns true if updated successfully, false otherwise.
 */
export async function updateAlbumRecordLabel(albumId: string, recordLabel: string): Promise<boolean> {
  const { error } = await supabase
    .from("albums")
    .update({ record_label: recordLabel })
    .eq("id", albumId);

  if (error) {
    // Ignore "already set" errors from trigger - that's fine
    if (error.message?.includes('record_label already set')) {
      return true;
    }
    console.error("Error updating album record label:", error);
    return false;
  }
  return true;
}
