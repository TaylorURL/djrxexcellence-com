import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { routes } from "@/constants/routes/RouteConstants";

const config = JSON.parse(
  readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
);

const matches = (path) =>
  config.rewrites.some((rewrite) =>
    new RegExp(`^${rewrite.source}$`).test(path),
  );

// These files must skip the rewrite. A JS file answered with the HTML shell
// throws an error the page can't recover from.
const servedFromDisk = [
  "/assets/index-DkQ1x2.js",
  "/assets/index-DkQ1x2.css",
  "/fonts/worksans-latin-var.woff2",
  "/agent/dylan-jordan.webp",
  "/art/house.svg",
  "/brand/remax-logo.svg",
  "/favicon.svg",
  "/icon-192.png",
  "/social-card.png",
  "/robots.txt",
  "/sitemap.xml",
  "/site.webmanifest",
];

describe("the single-page rewrite", () => {
  it("routes every path without a built file to a shell", () => {
    const paths = routes
      .filter(
        (route) => route.sitemap === false || route.key === "listingDetail",
      )
      .filter((route) => route.path !== "*")
      .map((route) => route.path.replace(/:[a-zA-Z]+/g, "sample-value"));

    for (const path of paths) {
      expect(matches(path), path).toBe(true);
    }
  });

  // Anything else must reach the host's 404, or search engines index it.
  it("leaves a path the router does not know to the 404 page", () => {
    for (const path of [
      "/no-such-page",
      "/areas/no-such-town",
      "/admin/nope",
    ]) {
      expect(matches(path), path).toBe(false);
    }
  });

  it("leaves static files to the filesystem", () => {
    for (const path of servedFromDisk) {
      expect(matches(path), path).toBe(false);
    }
  });
});
