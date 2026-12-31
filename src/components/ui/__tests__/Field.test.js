import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../../../..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

// Tailwind 3's base styles are not in a real cascade layer, so a strong
// selector there beats utilities. :where() keeps it at zero specificity.
describe("field styling does not outrank the utilities that override it", () => {
  const css = read("src/styles/index.css");

  it("keeps the field ground and ink at zero specificity", () => {
    expect(css).toMatch(
      /:where\(input:not\(\[type="checkbox"\]\).*\),\s*\n\s*:where\(select\),\s*\n\s*:where\(textarea\)\s*\{/,
    );
  });

  it("keeps the focus ground at zero specificity", () => {
    expect(css).toContain(":where(input, select, textarea):where(:focus)");
  });

  it("leaves no bare element selector setting a field's colours", () => {
    expect(css).not.toMatch(/^\s*input:focus,$/m);
    expect(css).not.toMatch(/^\s*input:not\(\[type="checkbox"\]\)/m);
  });
});
