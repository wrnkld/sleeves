import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextValue {
  /** The authenticated Supabase user, or null when logged out / loading. */
  user: User | null;
  /** Shorthand for user?.id ?? null */
  userId: string | null;
  /** Profile username (empty string while loading or signed out). */
  username: string;
  /** Profile avatar URL (empty string while loading or signed out). */
  avatarUrl: string;
  /** True while the initial session check is still in progress. */
  isLoading: boolean;
  /** Re-fetch profile data (username, avatar) from the database. */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  userId: null,
  username: "",
  avatarUrl: "",
  isLoading: true,
  refreshProfile: async () => {},
});

/**
 * Provides auth state + profile data (username, avatar) to the component tree.
 * Handles session lifecycle and a realtime subscription for profile changes.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Session lifecycle
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setIsLoading(false);
      if (session?.user) loadProfile(session.user.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT" || !session?.user) {
        setUser(null);
        setUsername("");
        setAvatarUrl("");
        return;
      }
      // Covers SIGNED_IN, INITIAL_SESSION, TOKEN_REFRESHED and USER_UPDATED so
      // a session that hydrates or refreshes late still reaches the app.
      setUser((prev) => (prev?.id === session.user.id ? prev : session.user));
      setIsLoading(false);
      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        loadProfile(session.user.id);
      }
    });


    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Realtime subscription for profile changes (avatar/username)
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel("profile-changes")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new) {
            setUsername(payload.new.username);
            setAvatarUrl(payload.new.avatar_url || "");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("username, avatar_url")
      .eq("id", userId)
      .single();

    if (data) {
      setUsername(data.username);
      setAvatarUrl(data.avatar_url || "");
    }
  };

  const refreshProfile = useCallback(async () => {
    if (user?.id) await loadProfile(user.id);
  }, [user?.id]);

  const value = useMemo(
    () => ({
      user,
      userId: user?.id ?? null,
      username,
      avatarUrl,
      isLoading,
      refreshProfile,
    }),
    [user, username, avatarUrl, isLoading, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Returns the current authenticated user from the nearest AuthProvider ancestor.
 * Avoids redundant `supabase.auth.getUser()` calls across pages and hooks.
 */
export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
