const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const grouped = new Intl.NumberFormat("en-US");

export function price(value) {
  return typeof value === "number" ? currency.format(value) : "Call for price";
}

export function number(value) {
  return typeof value === "number" ? grouped.format(value) : "—";
}

// A monthly dues range. A zero low end prints "Up to $30", since "$0 to $30"
// reads like a real charge.
export function duesRange({ monthlyLow, monthlyHigh }) {
  if (!(monthlyHigh > 0)) return "None";
  if (!(monthlyLow > 0)) return `Up to ${price(monthlyHigh)}`;
  return `${price(monthlyLow)} to ${price(monthlyHigh)}`;
}

// Price per square foot as a whole number, or null if either number is
// missing. Each caller adds its own wording.
export function pricePerSquareFoot(listing) {
  if (!listing?.price || !listing?.square_feet) return null;
  return Math.round(listing.price / listing.square_feet);
}

export function address(listing) {
  if (!listing) return "";
  const { streetAddress, city, state, zip } = listing;
  return [streetAddress, [city, state].filter(Boolean).join(", "), zip]
    .filter(Boolean)
    .join(" ");
}

// Days are counted on the office's calendar (Dayton, TX), not in elapsed hours:
// 11 PM last night is "Yesterday" at 9 AM, not "Today".
const ZONE = "America/Chicago";

const dayHere = (value = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value instanceof Date ? value : new Date(value));

export function relativeDate(value) {
  const then = new Date(value);
  if (Number.isNaN(then.getTime())) return "";
  const day = dayHere(then);
  const today = dayHere();
  if (day === today) return "Today";
  const days = Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) /
      86400000,
  );
  if (days === 1) return "Yesterday";
  if (days > 0 && days < 30) return `${days} days ago`;
  return then.toLocaleDateString("en-US", {
    timeZone: ZONE,
    month: "short",
    day: "numeric",
  });
}

/** The year here, for a line that names the office rather than the reader. */
export function currentYear() {
  return Number(dayHere().slice(0, 4));
}
