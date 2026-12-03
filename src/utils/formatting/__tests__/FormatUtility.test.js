import { describe, expect, it } from "vitest";
import { price, number, address } from "@/utils/formatting/FormatUtility";

describe("format", () => {
  it("falls back when a listing has no price", () => {
    expect(price(325000)).toBe("$325,000");
    expect(price(null)).toBe("Call for price");
    expect(number(null)).toBe("—");
  });

  it("joins an address without stray separators", () => {
    expect(
      address({
        streetAddress: "123 Oak St",
        city: "Dayton",
        state: "TX",
        zip: "77535",
      }),
    ).toBe("123 Oak St Dayton, TX 77535");
    expect(address(null)).toBe("");
  });
});
