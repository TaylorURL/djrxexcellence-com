import { Link } from "react-router-dom";

export function MenuLink({ to, label }) {
  return (
    <li>
      <Link
        to={to}
        className="block rounded-lg px-2.5 py-2 text-sm font-semibold text-ink transition-colors duration-fast ease-out hover:bg-surface-raised hover:text-brand-red"
      >
        {label}
      </Link>
    </li>
  );
}
