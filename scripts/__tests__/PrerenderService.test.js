import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

import { routeMeta } from "../../src/constants/routes/RouteMetaConstants.js";
import { sitemapRoutes } from "../../src/constants/routes/RouteConstants.js";
import { areas } from "../../src/constants/areas/AreaConstants.js";

const dist = path.join(process.cwd(), "dist");
const built = fs.existsSync(path.join(dist, "index.html"));

const documentFor = (route) =>
  route === "/"
    ? path.join(dist, "index.html")
    : path.join(dist, route.slice(1), "index.html");

// Read from the built sitemap, because listing routes come only from the
// database and the route config can't list them.
const sitemapFile = path.join(process.cwd(), "public", "sitemap.xml");
const published = fs.existsSync(sitemapFile)
  ? [...fs.readFileSync(sitemapFile, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((match) => match[1].replace("https://djrxexcellence.com", ""))
      .map((route) => route || "/")
  : sitemapRoutes.flatMap((route) =>
      route.expand === "areas"
        ? areas.map((area) => route.path.replace(":slug", area.slug))
        : [route.path],
    );

// Crawlers read the built HTML without running the bundle, so each route
// needs its own head tags in the file itself.
describe.skipIf(!built)("prerendered routes", () => {
  for (const [route, meta] of Object.entries(routeMeta)) {
    const file =
      route === "/"
        ? path.join(dist, "index.html")
        : path.join(dist, route.slice(1), "index.html");

    it(`${route} carries its own head and first screen`, () => {
      const html = fs.readFileSync(file, "utf8");
      const url = `https://djrxexcellence.com${route}`;

      expect(html).toContain(`<link rel="canonical" href="${url}" />`);
      expect(html).toContain(`content="${url}"`);
      expect(html).toContain(meta.description);
      expect(html).toMatch(/<title>[^<]+<\/title>/);
      expect(html).toContain('id="prerender"');
      expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    });
  }

  it("gives every route a title of its own", () => {
    const titles = Object.keys(routeMeta).map((route) => {
      const file =
        route === "/"
          ? path.join(dist, "index.html")
          : path.join(dist, route.slice(1), "index.html");
      return fs.readFileSync(file, "utf8").match(/<title>([^<]+)<\/title>/)[1];
    });
    expect(new Set(titles).size).toBe(titles.length);
  });
});

// Every route without its own file is served this shell. It must not carry the
// home page's canonical or hero preloads, which other pages never use.
describe.skipIf(!built)("the fallback shell", () => {
  const shell = built
    ? fs.readFileSync(path.join(dist, "app.html"), "utf8")
    : "";

  it("carries neither of the home hero's image preloads", () => {
    expect(shell).not.toContain("/art/terrain.svg");
    expect(shell).not.toContain("/agent/dylan-jordan");
  });

  it("claims no canonical of its own", () => {
    expect(shell).not.toContain('rel="canonical"');
    expect(shell).not.toContain('property="og:url"');
    expect(shell).toContain('<meta name="robots" content="noindex" />');
  });

  it("still boots the bundle", () => {
    expect(shell).toContain('rel="modulepreload"');
    expect(shell).toContain('<div id="root"></div>');
  });
});

// A sitemap URL without its own file would get the shell, which has no
// canonical, so crawlers couldn't place it.
describe.skipIf(!built)("every sitemap URL is a document of its own", () => {
  for (const route of published) {
    it(`${route} canonicalises to itself`, () => {
      const file = documentFor(route);
      expect(fs.existsSync(file)).toBe(true);
      expect(fs.readFileSync(file, "utf8")).toContain(
        `<link rel="canonical" href="https://djrxexcellence.com${route}" />`,
      );
    });
  }
});
