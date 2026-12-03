import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getClient,
  isConfigured,
  mayHaveSession,
  onClientReady,
} from "@/services/supabase/SupabaseService";
import { fetchProfile } from "@/services/profiles/ProfileService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [verifiedUser, setVerifiedUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isConfigured && mayHaveSession());

  useEffect(() => {
    if (!isConfigured) return undefined;
    let cancelled = false;
    let subscription = null;

    // getUser checks the stored token with the server, so screens trust a
    // verified user. The listener goes on first so no change is missed.
    async function bootstrap(client) {
      const { data: listener } = client.auth.onAuthStateChange(
        (_event, next) => {
          setSession(next);
          setVerifiedUser(next?.user ?? null);
        },
      );
      subscription = listener.subscription;
      if (cancelled) {
        subscription.unsubscribe();
        return;
      }
      const { data, error } = await client.auth.getUser();
      if (cancelled) return;
      setVerifiedUser(error ? null : (data.user ?? null));
      setLoading(false);
    }

    // Loads the SDK only when a session may exist; otherwise it waits until
    // signing in creates a client.
    const stopWaiting = onClientReady(bootstrap);
    if (mayHaveSession()) getClient();

    return () => {
      cancelled = true;
      stopWaiting();
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  const userId = verifiedUser?.id ?? null;

  const refreshProfile = useCallback(async () => {
    if (!isConfigured || !userId) {
      setProfile(null);
      return null;
    }
    const next = await fetchProfile(userId).catch(() => null);
    setProfile(next);
    return next;
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    if (!isConfigured || !userId) {
      setProfile(null);
      return undefined;
    }
    fetchProfile(userId)
      .then((next) => {
        if (!cancelled) setProfile(next);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const signOut = useCallback(async () => {
    const client = await getClient();
    if (client) await client.auth.signOut();
    setSession(null);
    setVerifiedUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: verifiedUser,
      profile,
      role: profile?.role ?? "member",
      isAgent: profile?.role === "agent",
      loading,
      refreshProfile,
      signOut,
    }),
    [session, verifiedUser, profile, loading, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
