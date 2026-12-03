import { describe, expect, it } from "vitest";
import { routes, sitemapRoutes } from "@/constants/routes/RouteConstants";

describe("routes", () => {
  it("keeps every key unique", () => {
    const keys = routes.map((route) => route.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps private routes out of the sitemap", () => {
    const paths = sitemapRoutes.map((route) => route.path);
    expect(paths).toContain("/");
    expect(paths).toContain("/fair-housing");
    expect(paths).not.toContain("/admin");
    expect(paths).not.toContain("/account");
    expect(paths).not.toContain("*");
  });

  it("gives every dynamic route in the sitemap something to expand from", () => {
    // Without `expand`, the sitemap would list the path with `:param` still
    // in it.
    sitemapRoutes
      .filter((route) => route.path.includes(":"))
      .forEach((route) => {
        expect(
          route.expand,
          `${route.path} declares no expansion`,
        ).toBeTruthy();
      });
  });
});
