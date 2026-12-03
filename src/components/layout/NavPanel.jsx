import { cn } from "@/utils/styles/ClassNameUtility";
import { PANEL_ID, menus } from "@/constants/navigation/HeaderNavConstants";

// One panel spans the whole page width so it never runs off screen.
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
