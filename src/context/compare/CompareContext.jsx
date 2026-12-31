import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { withLock } from "@/services/locks/LockService";

export const CompareContext = createContext(null);

const STORAGE_KEY = "dj-compare";
export const COMPARE_LIMIT = 4;

function read() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, COMPARE_LIMIT) : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }) {
  const [ids, setIds] = useState(read);
  // The list to build on once a write is refused, as in a private window.
  const unsaved = useRef(null);

  // Starts from the stored list, not this tab's copy, and holds one lock across
  // tabs from the read to the write, so two tabs can't drop each other's homes.
  const change = useCallback((update) => {
    const apply = () => {
      const next = update(unsaved.current ?? read());
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        unsaved.current = null;
      } catch {
        unsaved.current = next;
      }
      setIds(next);
    };
    withLock(STORAGE_KEY, apply);
  }, []);

  useEffect(() => {
    function onStorage(event) {
      if (event.key === STORAGE_KEY || event.key === null) setIds(read());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback(
    (id) =>
      change((current) => {
        if (current.includes(id)) return current.filter((item) => item !== id);
        if (current.length >= COMPARE_LIMIT) return current;
        return [...current, id];
      }),
    [change],
  );

  const remove = useCallback(
    (id) => change((current) => current.filter((item) => item !== id)),
    [change],
  );

  const clear = useCallback(() => change(() => []), [change]);

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      isFull: ids.length >= COMPARE_LIMIT,
      has: (id) => ids.includes(id),
      toggle,
      remove,
      clear,
    }),
    [ids, toggle, remove, clear],
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}
