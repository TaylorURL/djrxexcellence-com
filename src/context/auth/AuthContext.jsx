import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
    if (mayHaveSession()) getClient().catch(() => setLoading(false));

    return () => {
      cancelled = true;
      stopWaiting();
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  const userId = verifiedUser?.id ?? null;

  // Only the newest read for the account signed in now sets the profile: a
  // form can still hold the call it was given before a sign-out.
  const newestRead = useRef(0);
  const currentUser = useRef(null);

  const refreshProfile = useCallback(async () => {
    if (userId !== currentUser.current) return null;
    newestRead.current += 1;
    const read = newestRead.current;
    if (!isConfigured || !userId) {
      setProfile(null);
      return null;
    }
    const next = await fetchProfile(userId).catch(() => null);
    if (read === newestRead.current) setProfile(next);
    return next;
  }, [userId]);

  useEffect(() => {
    currentUser.current = userId;
    refreshProfile();
    return () => {
      newestRead.current += 1;
    };
  }, [refreshProfile, userId]);

  const signOut = useCallback(async () => {
    const client = await getClient();
    if (client) await client.auth.signOut();
    currentUser.current = null;
    newestRead.current += 1;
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
