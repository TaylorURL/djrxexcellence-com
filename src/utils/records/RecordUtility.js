// A time can come back from the database written another way than it was sent.
const isTime = (value) =>
  typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value);

export function sameValue(a, b) {
  if (a === b || (a == null && b == null)) return true;
  if (a == null || b == null) return false;
  if (isTime(a) && isTime(b)) return Date.parse(a) === Date.parse(b);
  if (typeof a === "object" && typeof b === "object") {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every((key) => sameValue(a[key], b[key]));
  }
  if (typeof a === "number" || typeof b === "number") {
    return a !== "" && b !== "" && Number(a) === Number(b);
  }
  return false;
}

// Whether a stored row already has every value in `changes`.
export function holds(row, changes) {
  return Object.keys(changes).every((key) => sameValue(row[key], changes[key]));
}
