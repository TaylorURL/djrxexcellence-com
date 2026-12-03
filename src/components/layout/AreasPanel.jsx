import { Link } from "react-router-dom";
import { areas } from "@/constants/areas/AreaConstants";
import { MenuFeature } from "@/components/layout/MenuFeature";

export function AreasPanel() {
  return (
    <div className="grid lg:grid-cols-[1fr_1fr_1.2fr]">
      <div className="p-6 lg:col-span-2">
        <p className="px-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
          Towns Served
        </p>
        <ul className="mt-2 grid grid-cols-2 gap-x-4 md:grid-cols-4">
          {areas.map((area) => (
            <li key={area.slug}>
              <Link
                to={`/areas/${area.slug}`}
                className="block rounded-lg px-2.5 py-1.5 transition-colors duration-fast ease-out hover:bg-surface-raised"
              >
                <span className="block text-sm font-semibold text-ink">
                  {area.name}
                </span>
                <span className="block text-xs text-ink-faint">
                  {area.schoolDistrict}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <MenuFeature
        art="map"
        title="Not one market, eight"
        body="School districts, flood maps and price patterns differ street to street out here."
        to="/areas"
        action="Compare Areas"
      />
    </div>
  );
}
