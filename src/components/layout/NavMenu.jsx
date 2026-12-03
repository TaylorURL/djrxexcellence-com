import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/utils/styles/ClassNameUtility";
import { PANEL_ID, menus } from "@/constants/navigation/HeaderNavConstants";

// One panel spans the whole page width so it never runs off screen. Open state
// lives in the header, whose hover area covers both the bar and the panel.
export function NavTriggers({ open, onOpen }) {
  const { pathname } = useLocation();
  const triggerRefs = useRef({});

  useEffect(() => {
    if (!open) return undefined;

    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      onOpen(null);
      triggerRefs.current[open]?.focus();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onOpen]);

  return menus.map(({ key, label, matchPath }) => {
    const active = matchPath ? pathname.startsWith(matchPath) : false;
    const isOpen = open === key;

    return (
      <button
        key={key}
        ref={(node) => {
          triggerRefs.current[key] = node;
        }}
        type="button"
        aria-expanded={isOpen}
        aria-controls={PANEL_ID}
        onMouseEnter={() => onOpen(key)}
        onClick={() => onOpen(isOpen ? null : key)}
        className={cn(
          "inline-flex h-11 items-center gap-1 text-sm font-semibold transition-colors duration-fast ease-out",
          active || isOpen ? "text-brand-red" : "text-ink hover:text-brand-red",
        )}
      >
        {label}
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform duration-fast ease-out",
            isOpen && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
    );
  });
}

export function NavPanel({ open }) {
  const entry = menus.find((menu) => menu.key === open);

  return (
    <div
      id={PANEL_ID}
      // Classes, not the hidden attribute: a display utility would override
      // `hidden` and keep a closed panel open.
      className={cn(
        "absolute inset-x-0 top-full z-panel",
        entry ? "hidden lg:block" : "hidden",
      )}
    >
      <div className="page-shell pt-2">
        <div className="overflow-hidden rounded-2xl border border-surface-line bg-surface shadow-lift">
          {entry ? <entry.Panel /> : null}
        </div>
      </div>
    </div>
  );
}
