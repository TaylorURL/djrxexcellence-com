import { routeMeta } from "@/constants/routes/RouteMetaConstants";
import { number, price } from "@/utils/formatting/FormatUtility";

/** About what a search result shows before it cuts the text. */
const DESCRIPTION_LENGTH = 155;

export function metaFor(path) {
  return routeMeta[path] ?? null;
}

// Head text for one area page. `AreaDetailView` and scripts/PrerenderService.js both
// call this so the built page and the live page say the same thing.
export function areaMetaFor(area) {
  return {
    title: `${area.name}, TX Real Estate`,
    description: `Homes for sale in ${area.name}, ${area.county}: ${area.schoolDistrict}, ZIP ${area.zips.join(", ")}, tax and insurance rates, and what to check before an offer.`,
  };
}

// Cuts at a word so a search result never ends partway through one.
function shortened(text) {
  const plain = text.replace(/\s+/g, " ").trim();
  if (plain.length <= DESCRIPTION_LENGTH) return plain;
  const cut = plain.slice(0, DESCRIPTION_LENGTH - 2);
  return `${cut.slice(0, cut.lastIndexOf(" "))}...`;
}

// Head text for one listing, used the same way as `areaMetaFor`.
export function listingMetaFor(listing) {
  return {
    title: `${listing.street_address}, ${listing.city} TX`,
    description: listing.description?.trim()
      ? shortened(listing.description)
      : `${price(listing.price)} in ${listing.city}, Texas. ${number(listing.beds)} bed, ${number(listing.baths)} bath, ${number(listing.square_feet)} square feet.`,
  };
}
