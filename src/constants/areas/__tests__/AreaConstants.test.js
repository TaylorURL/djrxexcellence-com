import { describe, expect, it } from "vitest";
import { areas } from "@/constants/areas/AreaConstants";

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
});
