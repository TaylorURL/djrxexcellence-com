// The browser bar color, built from the current theme's `--surface` value so
// the two always match.
export function barTint() {
  const channels = getComputedStyle(document.documentElement)
    .getPropertyValue("--surface")
    .trim();
  return channels ? `rgb(${channels})` : "";
}
