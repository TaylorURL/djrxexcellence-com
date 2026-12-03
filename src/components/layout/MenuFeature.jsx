import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Art from "@/components/art/Art";

// The picture at the end of a menu panel. It is decoration, so it has no label.
export function MenuFeature({ art, title, body, to, action }) {
  return (
    <div className="flex items-center gap-6 bg-surface-raised p-6">
      <Art
        src={`/art/${art}.svg`}
        width={120}
        height={120}
        loading="lazy"
        className="hidden h-20 w-auto shrink-0 object-contain xl:block"
      />
      <div>
        <p className="font-display text-lg font-semibold leading-snug">
          {title}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>
        <Link
          to={to}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-red"
        >
          {action}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
