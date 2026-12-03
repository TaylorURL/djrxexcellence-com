import { useEffect, useRef, useState } from "react";
import { agent } from "@/constants/site/SiteConfig";
import { cn } from "@/utils/styles/ClassNameUtility";

const initials = agent.name
  .split(" ")
  .map((part) => part[0])
  .join("");

const stem = agent.headshot.replace(/\.[a-z]+$/i, "");

// The hero's box for the portrait. Keep this and the srcset identical to the
// preload in index.html, or the portrait downloads twice.
const heroSizes = "(min-width: 1024px) 24rem, 22rem";

/** How long to wait before asking for the portrait again. */
const RETRY_MS = 800;

// Shows the monogram if the headshot can't load. It retries once first, since
// a dropped connection looks the same as a missing file.
export default function AgentPortrait({
  className,
  priority = false,
  sizes = heroSizes,
}) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Empty on the first attempt, so the candidate this resolves stays the one
  // the head preload in index.html already asked for.
  const retry = attempt === 0 ? "" : `?retry=${attempt}`;

  function askAgain() {
    if (attempt > 0) {
      setFailed(true);
      return;
    }
    timer.current = setTimeout(() => setAttempt(1), RETRY_MS);
  }

  if (failed) {
    return (
      <div
        role="img"
        aria-label={agent.name}
        className={cn(
          "flex items-center justify-center rounded-2xl bg-brand-blue-deep font-display text-6xl font-semibold text-white",
          className,
        )}
      >
        {initials}
      </div>
    );
  }

  return (
    <picture key={attempt}>
      <source
        type="image/webp"
        srcSet={`${stem}-500.webp${retry} 500w, ${stem}-720.webp${retry} 720w, ${stem}.webp${retry} 1000w`}
        sizes={sizes}
      />
      <img
        src={`${agent.headshot}${retry}`}
        alt={`${agent.name}, ${agent.title}`}
        width={1000}
        height={1250}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        onError={askAgain}
        className={cn("bg-surface-sunken object-cover", className)}
      />
    </picture>
  );
}
