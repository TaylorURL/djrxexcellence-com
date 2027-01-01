import { agent, brokerage, market } from "@/constants/site/SiteConfig";

// Head text per route, written into each built page by scripts/PrerenderService.js.
// A page listed here must pass the same text to `SEO`.
export const routeMeta = {
  "/": {
    title: "Homes for Sale in Dayton, TX",
    description: `Buy and sell in Dayton, Texas and Liberty County with ${agent.name} of ${brokerage.name}. See listings and what your home is worth.`,
  },
  "/listings": {
    title: "Dayton Area Home Listings",
    description:
      "Search homes for sale in Dayton, Liberty, Cleveland, Hardin, Crosby, Huffman, Mont Belvieu and Baytown, with a map, saved searches and comparison.",
  },
  "/areas": {
    title: "Areas Served",
    description:
      "Tax rates, insurance, MUD and HOA fees and school districts in Dayton, Liberty and six nearby towns, and what the same price costs to own in each.",
  },
  "/about": {
    title: `About ${agent.name}`,
    description: `${agent.name} represents buyers and sellers across ${market.county} and the towns around it, out of ${brokerage.name} in ${market.primary}.`,
  },
  "/contact": {
    title: "Contact",
    description: `Reach ${agent.name} at ${brokerage.name} in ${market.primary}. Buying, selling, or still deciding, send the question and get the next step back.`,
  },
  "/faq": {
    title: "Buyer and Seller FAQ",
    description:
      "Down payments, option periods, surveys, flood insurance, asking price and closing timelines, answered for Dayton and Liberty County.",
  },
  "/privacy": {
    title: "Privacy Policy",
    description:
      "What this site collects, why it collects it, how long it is kept, and how to have it deleted.",
  },
  "/terms": {
    title: "Terms of Use",
    description:
      "The terms that apply to using this site, its listing information, its accounts and its comment threads.",
  },
  "/accessibility": {
    title: "Accessibility Statement",
    description:
      "The accessibility standard this site is built to, what is known to fall short of it, and how to report a barrier.",
  },
  "/fair-housing": {
    title: "Fair Housing",
    description:
      "The fair housing commitment this office operates under, what it means in practice, and where to file a complaint.",
  },
};
