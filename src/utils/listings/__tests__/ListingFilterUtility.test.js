import { describe, expect, it } from "vitest";
import {
  describeFilters,
  paramsToFilters,
  paramsToRecord,
  recordToParams,
} from "@/utils/listings/ListingFilterUtility";

describe("listing filters", () => {
  it("reads numbers from search params and drops junk", () => {
    const params = new URLSearchParams(
      "q=oak&city=Dayton&min=abc&max=400000&beds=3",
    );
    const filters = paramsToFilters(params);

    expect(filters.search).toBe("oak");
    expect(filters.city).toBe("Dayton");
    expect(filters.minPrice).toBeUndefined();
    expect(filters.maxPrice).toBe(400000);
    expect(filters.minBeds).toBe(3);
  });

  it("round trips a saved search record", () => {
    const params = new URLSearchParams("city=Liberty&beds=4&sort=price_asc");
    const record = paramsToRecord(params);

    expect(record).toEqual({ city: "Liberty", beds: "4", sort: "price_asc" });
    expect(recordToParams(record).toString()).toBe(
      "city=Liberty&beds=4&sort=price_asc",
    );
  });

  it("describes a record without leaking the sort key", () => {
    expect(describeFilters({ city: "Dayton", beds: "3", sort: "newest" })).toBe(
      "Area Dayton, Beds 3",
    );
    expect(describeFilters({})).toBe("Every listing");
  });
});
