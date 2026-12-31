import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import BrandLockup from "@/components/ui/BrandLockup";
import { brokerage } from "@/constants/site/SiteConfig";

const root = path.resolve(import.meta.dirname, "../../../..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

function viewBox(svg) {
  const match = svg.match(/viewBox="([\d.\s-]+)"/);
  if (!match) throw new Error("no viewBox");
  const [, , width, height] = match[1].trim().split(/\s+/).map(Number);
  return { width, height };
}

describe("the icon a tab shows", () => {
  // The full logo squeezed into a square is a smear at 16px.
  it("is close enough to square to fill a 16px tile", () => {
    const { width, height } = viewBox(read("public/favicon.svg"));
    expect(width / height).toBeLessThan(1.4);
  });

  it("is the same artwork as the pin the lockup carries", () => {
    expect(read("public/favicon.svg")).toBe(read("public/brand/remax-pin.svg"));
  });

  it("carries no background, so a dark tab strip shows through", () => {
    expect(read("public/favicon.svg")).not.toMatch(
      /<rect[^>]*fill="#(?!fff\b)/,
    );
  });

  it("keeps a reversed lockup for the social card's dark ground", () => {
    expect(read("scripts/SocialCardService.js")).toContain(
      "remax-logo-light.svg",
    );
    expect(read("public/brand/remax-logo-light.svg")).toContain(
      'fill="#ffffff"',
    );
    expect(read("public/brand/remax-logo.svg")).toContain('fill="#000e35"');
  });
});

// An <img> can't take its color from the page, so the logo is inline SVG and
// follows the theme's text color.
describe("the lockup on the page", () => {
  const lockup = read("src/components/ui/BrandLockup.jsx");
  const css = read("src/styles/index.css");

  it("draws its wordmark in the colour it inherits", () => {
    expect(lockup).toContain('fill="currentColor"');
    render(<BrandLockup width={102} height={28} />);
    const mark = screen.getByRole("img", { name: brokerage.name });
    expect(mark.tagName.toLowerCase()).toBe("svg");
    expect(document.querySelectorAll("img")).toHaveLength(0);
  });

  it("takes navy on paper and white on the dark ground", () => {
    expect(css).toMatch(/\.brand-lockup\s*\{\s*color:\s*#000e35;\s*\}/);
    expect(css).toMatch(
      /\[data-theme="dark"\]\s+\.brand-lockup\s*\{\s*color:\s*#ffffff;\s*\}/,
    );
  });
});
