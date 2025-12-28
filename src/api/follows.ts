import { supabase } from "@/integrations/supabase/client";

/**
 * Check if one user follows another
 */
export async function checkFollowStatus(followerId: string, followingId: string) {
  const { data, error } = await supabase
    .from("follows")
    .select("*")
    .eq("follower", followerId)
    .eq("following", followingId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

/**
 * Follow a user
 */
export async function follow(followerId: string, followingId: string) {
  const { error } = await supabase
    .from("follows")
    .insert({
      follower: followerId,
      following: followingId,
    });

  if (error) throw error;
}

/**
 * Unfollow a user
 */
export async function unfollow(followerId: string, followingId: string) {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower", followerId)
    .eq("following", followingId);

  if (error) throw error;
}

