import { useCallback, useRef, useState } from "react";

// Saves one text per row, a row's saves one after another. Typed text stays in
// `fields` until it is stored, so a refusal or a redrawn row can't drop it.
export function useRowTexts(save) {
  const [fields, setFields] = useState({});
  const latest = useRef({});
  const stored = useRef(new Map());
  const queues = useRef(new Map());

  const put = useCallback((id, field) => {
    const next = { ...latest.current };
    if (field) next[id] = field;
    else delete next[id];
    latest.current = next;
    setFields(next);
  }, []);

  const submit = useCallback(
    (id, text, shown) => {
      const field = latest.current[id];
      if (!field && text === shown) return;
      // Leaving a refused text as it was must not write over the other window's.
      if (field?.text === text && !field.retry) return;
      put(id, { text });

      const run = async () => {
        const seen = stored.current.has(id) ? stored.current.get(id) : shown;
        let failure = null;
        try {
          if (text !== seen) await save(id, text, seen);
          stored.current.set(id, text);
        } catch (caught) {
          failure = { text, message: caught.message, retry: !caught.stored };
          if (caught.stored) {
            failure.stored = caught.storedText;
            stored.current.set(id, caught.storedText);
          }
        }
        // A newer text for the row is already waiting to be saved.
        if (latest.current[id]?.text === text) put(id, failure);
      };
      queues.current.set(
        id,
        (queues.current.get(id) ?? Promise.resolve()).then(run),
      );
    },
    [put, save],
  );

  return { fields, submit };
}
