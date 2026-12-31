import { routeMeta } from "@/constants/routes/RouteMetaConstants";

export function metaFor(path) {
  return routeMeta[path] ?? null;
}

// Head text for one area page. `AreaDetailView` and scripts/PrerenderService.js both
// call this so the built page and the live page say the same thing.
export function areaMetaFor(area) {
  return {
    title: `${area.name}, TX Real Estate`,
    heading: `${area.name}, Texas`,
    description: `Homes for sale in ${area.name}, ${area.county}. ${area.schoolDistrict}, ZIP ${area.zips.join(" and ")}, the tax and insurance rates that set the monthly payment, and what to check before an offer goes in.`,
  };
}
