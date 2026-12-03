import { useEffect, useRef } from "react";

// A ring at the cursor on click, drawn on its own fixed layer so no parent can
// clip it. The layer ignores pointer events, so clicks pass through.
export default function ClickSpark() {
  const layer = useRef(null);

  useEffect(() => {
    const node = layer.current;
    if (!node) return undefined;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    function onPointerDown(event) {
      if (still.matches || event.button !== 0) return;
      const ring = document.createElement("span");
      ring.className = "click-ring rounded-full";
      ring.style.left = `${event.clientX}px`;
      ring.style.top = `${event.clientY}px`;
      ring.addEventListener("animationend", () => ring.remove());
      node.appendChild(ring);
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <div
      ref={layer}
      aria-hidden="true"
      className="click-layer pointer-events-none fixed inset-0 z-effect"
    />
  );
}
