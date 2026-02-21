/**
 * Internal helper to call the Apple Music API via Supabase Edge Function.
 */

import { supabase } from "@/integrations/supabase/client";

export async function callAppleMusicAPI(body: Record<string, string>) {
  const { data, error } = await supabase.functions.invoke("apple-music", {
    body,
  });

  if (error) {
    throw new Error(error.message || "Apple Music request failed");
  }

  return data;
}
