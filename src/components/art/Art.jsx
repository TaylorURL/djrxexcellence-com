import { useEffect, useRef, useState } from "react";

/** How long to wait before asking for the file again. */
const RETRY_MS = 800;

/** How many times to ask again before giving the space back. */
const RETRIES = 1;

// A decorative image (empty alt). Retries once on a fresh URL after a dropped
// connection; if that fails too, it is removed so no empty box is left.
export default function Art({ src, className, width, height, loading }) {
  const [attempt, setAttempt] = useState(0);
  const [gone, setGone] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (gone) return null;

  function askAgain() {
    if (attempt >= RETRIES) {
      setGone(true);
      return;
    }
    timer.current = setTimeout(
      () => setAttempt((count) => count + 1),
      RETRY_MS,
    );
  }

  return (
    <img
      key={attempt}
      src={attempt === 0 ? src : `${src}?retry=${attempt}`}
      alt=""
      aria-hidden="true"
      width={width}
      height={height}
      loading={loading}
      onError={askAgain}
      className={className}
    />
  );
}
