import {
  monthlyPrincipalAndInterest,
  nonNegative,
} from "@/utils/costs/MortgageUtility";
import {
  communityCosts,
  mudAddOn,
  pidAddOn,
} from "@/constants/costs/CarryingCostConstants";
import { areaBySlug } from "@/utils/areas/AreaUtility";

// Parts of a monthly payment in chart order. The loan comes first, so the
// parts that differ by town sit together at one end of the bar.
export const costSegments = [
  { key: "loan", label: "Principal and Interest", tone: "loan" },
  { key: "taxes", label: "Property Taxes", tone: "taxes" },
  { key: "insurance", label: "Insurance", tone: "insurance" },
  { key: "districts", label: "MUD, PID and HOA", tone: "districts" },
];

// What a bar measures. `town` leaves out the loan, which is the same in every
// town, so the differences show. Both views start at zero.
export const costViews = [
  {
    key: "full",
    label: "Full Payment",
    total: "total",
    segments: costSegments,
  },
  {
    key: "town",
    label: "What The Town Adds",
    total: "townCost",
    segments: costSegments.filter((segment) => segment.key !== "loan"),
  },
];

export function viewByKey(key) {
  return costViews.find((view) => view.key === key) ?? costViews[0];
}

/** Midpoint of a low/high band, used where a single figure has to stand in. */
function midpoint(low, high) {
  return (nonNegative(low) + nonNegative(high)) / 2;
}

// Monthly MUD, PID and HOA cost. `level` is `none`, `typical` (the town's
// usual), or `high` (a new subdivision with all three).
export function districtMonthly(entry, homePrice, level = "typical") {
  if (!entry || level === "none") return { mud: 0, pid: 0, hoa: 0, total: 0 };

  const value = nonNegative(homePrice);
  const weight = { common: 1, some: 0.5, rare: 0 };
  const share = level === "high" ? 1 : (weight[entry.mud] ?? 0);
  const pidShare = level === "high" ? 1 : (weight[entry.pid] ?? 0);
  const hoaShare = level === "high" ? 1 : (weight[entry.hoa.prevalence] ?? 0);

  const mudRate =
    level === "high" ? mudAddOn.high : midpoint(mudAddOn.low, mudAddOn.high);
  const mud = (value * (mudRate / 100) * share) / 12;

  const pidAnnual =
    level === "high"
      ? pidAddOn.annualHigh
      : midpoint(pidAddOn.annualLow, pidAddOn.annualHigh);
  const pid = (pidAnnual * pidShare) / 12;

  const hoa =
    (level === "high"
      ? entry.hoa.monthlyHigh
      : midpoint(entry.hoa.monthlyLow, entry.hoa.monthlyHigh)) * hoaShare;

  return { mud, pid, hoa, total: mud + pid + hoa };
}

// Monthly cost of one town at one price. Taxes and insurance come from the
// town's rates, so the same price costs a different amount in each town.
export function communityMonthly({
  entry,
  homePrice,
  downPercent,
  rate,
  years = 30,
  districts = "typical",
}) {
  const value = nonNegative(homePrice);
  const down = (value * nonNegative(downPercent)) / 100;
  const loan = Math.max(value - down, 0);

  const principalAndInterest = monthlyPrincipalAndInterest(
    loan,
    nonNegative(rate),
    nonNegative(years),
  );
  const taxes = (value * (nonNegative(entry.taxRate) / 100)) / 12;
  const insurance = (value * (nonNegative(entry.insuranceRate) / 100)) / 12;
  const district = districtMonthly(entry, value, districts);

  const townCost = taxes + insurance + district.total;

  return {
    slug: entry.slug,
    loan: principalAndInterest,
    taxes,
    insurance,
    districts: district.total,
    breakdown: district,
    townCost,
    total: principalAndInterest + townCost,
  };
}

// Every town at one set of inputs, cheapest first. Names come from
// AreaConstants so a town is spelled one way.
export function compareCommunities(inputs, sortBy = "total") {
  return communityCosts
    .map((entry) => {
      const area = areaBySlug(entry.slug);
      return {
        ...communityMonthly({ ...inputs, entry }),
        entry,
        name: area?.name ?? entry.slug,
        county: area?.county ?? "",
        schoolDistrict: area?.schoolDistrict ?? "",
      };
    })
    .sort((a, b) => a[sortBy] - b[sortBy]);
}

/** The gap between the cheapest and priciest town, shown above the chart. */
export function costSpread(rows, field = "total") {
  if (rows.length < 2) return null;
  const cheapest = rows[0];
  const dearest = rows[rows.length - 1];
  const monthly = dearest[field] - cheapest[field];
  return { cheapest, dearest, monthly, annual: monthly * 12 };
}

export function costsBySlug(slug) {
  return communityCosts.find((entry) => entry.slug === slug) ?? null;
}
