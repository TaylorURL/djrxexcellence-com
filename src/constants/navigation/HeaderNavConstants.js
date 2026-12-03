import { AreasPanel } from "@/components/layout/AreasPanel";
import { BuyPanel } from "@/components/layout/BuyPanel";
import { SellPanel } from "@/components/layout/SellPanel";

/** The one panel every menu fills, named so a trigger can point at it. */
export const PANEL_ID = "header-menu-panel";

// Menus in the order a buyer or seller needs them. `matchPath` highlights a
// menu while the visitor is on a page under it.
export const menus = [
  { key: "buy", label: "Buy", matchPath: "/listings", Panel: BuyPanel },
  { key: "sell", label: "Sell", Panel: SellPanel },
  { key: "areas", label: "Areas", matchPath: "/areas", Panel: AreasPanel },
];
