import { describe, expect, it } from "vitest";
import { areaByCity, areaBySlug, areas } from "@/constants/areas/AreaConstants";

describe("areas", () => {
  it("gives every area a slug, district and coordinates", () => {
    areas.forEach((area) => {
      expect(area.slug).toMatch(/^[a-z-]+$/);
      expect(area.schoolDistrict).toBeTruthy();
      expect(area.zips.length).toBeGreaterThan(0);
      expect(Number.isFinite(area.center.lat)).toBe(true);
      expect(Number.isFinite(area.center.lng)).toBe(true);
    });
  });

  it("looks an area up by slug and by city name", () => {
    expect(areaBySlug("dayton").name).toBe("Dayton");
    expect(areaByCity("  dayton ").slug).toBe("dayton");
    expect(areaBySlug("nowhere")).toBeNull();
    expect(areaByCity("")).toBeNull();
  });
});
