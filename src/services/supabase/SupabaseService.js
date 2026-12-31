import { loadAgain } from "@/services/files/PageFileService";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && anonKey);

// The SDK is loaded on first use, not imported at the top: it is the largest
// module, and a static import would delay the first render.
let client = null;
let pending = null;

// Callbacks waiting for the client to be created somewhere else (for example
// the header waiting on sign-in), without loading the SDK themselves.
const waiting = new Set();

export function onClientReady(callback) {
  if (client) {
    callback(client);
    return () => {};
  }
  waiting.add(callback);
  return () => waiting.delete(callback);
}

export async function getClient() {
  if (client) return client;
  if (!isConfigured) return null;
  if (!pending) {
    pending = loadAgain(() => import("@supabase/supabase-js"))
      .then(({ createClient }) => {
        client = createClient(url, anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
        for (const callback of [...waiting]) {
          waiting.delete(callback);
          callback(client);
        }
        return client;
      })
      .catch((error) => {
        // The next call asks for the file again.
        pending = null;
        throw error;
      });
  }
  return pending;
}

export async function requireClient() {
  const instance = await getClient();
  if (!instance) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }
  return instance;
}

// Where the SDK stores a session (and a sign-in's verifier). With neither,
// there is nothing to restore, so the SDK need not load.
const sessionKey = `sb-${String(url).split("//")[1]?.split(".")[0]}-auth-token`;

export function mayHaveSession() {
  if (!isConfigured) return false;
  try {
    if (window.localStorage.getItem(sessionKey)) return true;
    if (window.localStorage.getItem(`${sessionKey}-code-verifier`)) return true;
  } catch {
    /* a private window refuses storage, and refuses to persist a session too */
  }
  // A confirmation or recovery link hands the tokens over in the fragment, so
  // the client has to be there to read them before the browser drops it.
  return window.location.hash.includes("access_token=");
}

// Public reads go straight to PostgREST as plain GETs so visitors never load
// the SDK. Sessions and writes still use the SDK.
export async function selectFrom(table, params, { count = false } = {}) {
  if (!isConfigured) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }
  const headers = { apikey: anonKey, Authorization: `Bearer ${anonKey}` };
  if (count) headers.Prefer = "count=exact";

  const query = new URLSearchParams(params);
  const response = await fetch(`${url}/rest/v1/${table}?${query}`, { headers });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Reading ${table} failed with ${response.status}: ${detail.slice(0, 200)}`,
    );
  }

  const rows = await response.json();
  // The header reads `0-11/57`, and carries `*` for the range when nothing was
  // paged. Absent it, the page in hand is the whole answer.
  const total = Number(response.headers.get("content-range")?.split("/")[1]);
  return { rows, total: Number.isFinite(total) ? total : rows.length };
}

// A public object's URL is a fixed path, so it is built here and works before
// the SDK has loaded.
export function publicStorageUrl(bucket, path) {
  if (!isConfigured || !path) return null;
  return encodeURI(`${url}/storage/v1/object/public/${bucket}/${path}`);
}
