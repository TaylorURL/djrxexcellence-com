import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { routes } from "@/constants/routes/RouteConstants";

const config = JSON.parse(
  readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
);

// Pages without their own file get `app.html`, not `index.html`: index.html is
// the home page, with its canonical link and hero image preloads.
const spaRewrite = config.rewrites.find(
  (rewrite) => rewrite.destination === "/app.html",
);

const matches = new RegExp(`^${spaRewrite.source}$`);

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
  it("routes every path the router serves to the shell", () => {
    const paths = routes
      .filter((route) => route.path !== "*")
      .map((route) => route.path.replace(/:[a-zA-Z]+/g, "sample-value"));

    for (const path of paths) {
      expect(matches.test(path), path).toBe(true);
    }
  });

  it("routes a path the router does not know to the shell", () => {
    expect(matches.test("/no-such-page")).toBe(true);
  });

  it("leaves static files to the filesystem", () => {
    for (const path of servedFromDisk) {
      expect(matches.test(path), path).toBe(false);
    }
  });
});
