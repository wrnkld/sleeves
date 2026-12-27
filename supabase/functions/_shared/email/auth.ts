import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export interface Caller {
  id: string;
  email: string | null;
  isAdmin: boolean;
}

/** The signed-in user behind a request, or null (signed out, or only the public key was sent). */
export async function getCaller(req: Request, admin: SupabaseClient): Promise<Caller | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);

  const client = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return null;

  const { data: role } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .eq("role", "admin")
    .maybeSingle();

  return { id: data.user.id, email: data.user.email ?? null, isAdmin: !!role };
}
