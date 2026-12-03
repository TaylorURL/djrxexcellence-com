import { MenuColumn } from "@/components/layout/MenuColumn";
import { MenuLink } from "@/components/layout/MenuLink";
import { MenuFeature } from "@/components/layout/MenuFeature";

const sellLinks = [
  { to: "/#valuation", label: "What Your Home Is Worth" },
  { to: "/contact", label: "Talk to Dylan" },
  { to: "/faq", label: "Common Questions" },
];

export function SellPanel() {
  return (
    <div className="grid lg:grid-cols-[1fr_1.4fr]">
      <MenuColumn title="Selling">
        {sellLinks.map((link) => (
          <MenuLink key={link.to} {...link} />
        ))}
      </MenuColumn>
      <MenuFeature
        art="checklist"
        title="Find out what yours would sell for"
        body="What has closed nearby, and the repairs that move the number either direction."
        to="/#valuation"
        action="Get a Valuation"
      />
    </div>
  );
}
