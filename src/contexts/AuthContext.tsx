import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

interface AuthContextValue {
  /** The authenticated Supabase user, or null when logged out / loading. */
  user: User | null;
  /** Shorthand for user?.id ?? null */
  userId: string | null;
}

const AuthContext = createContext<AuthContextValue>({ user: null, userId: null });

export const AuthProvider = AuthContext.Provider;

/**
 * Returns the current authenticated user from the nearest Layout ancestor.
 * Avoids redundant `supabase.auth.getUser()` calls across pages and hooks.
 */
export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
