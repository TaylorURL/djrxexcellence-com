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

    // getUser puts the stored token to the auth server, so the identity every
    // screen below trusts is one the server has verified rather than what the
    // browser happens to be holding. The listener is attached first and the
    // verification made against the same instance, leaving no window where a
    // state change goes unheard.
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

    // Fetching the SDK is what asking it about the session costs, and a visitor
    // holding no session has nothing to ask about. So the question is only put
    // when there is something to restore; the rest of the time this waits, and
    // takes up the session the moment signing in brings a client into being.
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
