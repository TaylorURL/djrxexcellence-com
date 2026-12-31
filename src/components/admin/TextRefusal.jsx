// Why a typed text was not saved, shown under its field with the stored one.
export default function TextRefusal({ field }) {
  if (!field?.message) return null;
  return (
    <span
      role="alert"
      className="mt-1 block text-xs font-medium text-brand-red"
    >
      {field.message}
      {field.stored === undefined ? null : (
        <span className="mt-1 block whitespace-pre-line text-ink-muted">
          Stored now: {field.stored || "nothing"}
        </span>
      )}
    </span>
  );
}
