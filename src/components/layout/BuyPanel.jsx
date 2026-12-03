import { MenuColumn } from "@/components/layout/MenuColumn";
import { MenuLink } from "@/components/layout/MenuLink";
import { MenuFeature } from "@/components/layout/MenuFeature";

const buySearches = [
  { to: "/listings", label: "All Listings" },
  { to: "/listings?type=single_family", label: "Single Family Homes" },
  { to: "/listings?type=land", label: "Land and Acreage" },
  { to: "/listings?type=farm_ranch", label: "Farm and Ranch" },
  { to: "/listings?max=300000", label: "Under $300,000" },
];

const buyShortlist = [
  { to: "/saved", label: "Saved Homes" },
  { to: "/compare", label: "Compare Homes" },
  { to: "/account/searches", label: "Saved Searches" },
];

export function BuyPanel() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr]">
      <MenuColumn title="Search">
        {buySearches.map((link) => (
          <MenuLink key={link.to} {...link} />
        ))}
      </MenuColumn>
      <MenuColumn title="Your Shortlist">
        {buyShortlist.map((link) => (
          <MenuLink key={link.to} {...link} />
        ))}
      </MenuColumn>
      <MenuFeature
        art="house"
        title="Every home on the market"
        body="Map view, ten filters, and a search you can save and run again in one click."
        to="/listings"
        action="Browse Listings"
      />
    </div>
  );
}
