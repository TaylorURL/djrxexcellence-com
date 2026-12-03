import { describe, expect, it } from "vitest";
import { listingSchema, breadcrumbSchema } from "@/utils/seo/SchemaUtility";

describe("schema", () => {
  const listing = {
    id: "1",
    slug: "123-oak",
    title: "123 Oak St",
    status: "active",
    price: 325000,
    street_address: "123 Oak St",
    city: "Dayton",
    state: "TX",
    zip: "77535",
    beds: 3,
    baths: 2,
    square_feet: 1850,
    year_built: 2015,
  };

  it("builds an offer only when there is a price", () => {
    expect(listingSchema(listing).offers.price).toBe(325000);
    expect(listingSchema({ ...listing, price: null }).offers).toBeUndefined();
  });

  it("marks a sold listing as unavailable", () => {
    expect(
      listingSchema({ ...listing, status: "sold" }).offers.availability,
    ).toBe("https://schema.org/SoldOut");
  });

  it("numbers breadcrumb positions from one", () => {
    const crumbs = breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Listings", path: "/listings" },
    ]);
    expect(crumbs.itemListElement.map((item) => item.position)).toEqual([1, 2]);
  });
});
