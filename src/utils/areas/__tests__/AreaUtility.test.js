import { describe, expect, it } from "vitest";
import { areaByCity, areaBySlug } from "@/utils/areas/AreaUtility";

describe("area lookups", () => {
  it("looks an area up by slug and by city name", () => {
    expect(areaBySlug("dayton").name).toBe("Dayton");
    expect(areaByCity("  dayton ").slug).toBe("dayton");
    expect(areaBySlug("nowhere")).toBeNull();
    expect(areaByCity("")).toBeNull();
  });
});
