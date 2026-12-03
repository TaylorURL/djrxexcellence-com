export function MenuColumn({ title, children }) {
  return (
    <div className="p-6">
      <p className="px-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
        {title}
      </p>
      <ul className="mt-2 space-y-0.5">{children}</ul>
    </div>
  );
}
