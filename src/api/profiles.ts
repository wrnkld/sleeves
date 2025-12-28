import { supabase } from "@/integrations/supabase/client";

/**
 * Get current authenticated user
 */
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

/**
 * Get current session
 */
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
}

/**
 * Get profile by username
 */
export async function getProfileByUsername(username: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get profile header data (username and avatar) by user ID
 */
export async function getProfileHeaderData(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, avatar_url")
    .eq("id", userId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update profile
 */
export async function updateProfile(
  userId: string,
  updates: {
    username: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  }
) {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      username: updates.username.trim(),
      first_name: updates.first_name?.trim() || null,
      last_name: updates.last_name?.trim() || null,
      avatar_url: updates.avatar_url,
    })
    .eq("id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

