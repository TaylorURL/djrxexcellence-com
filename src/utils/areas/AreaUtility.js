import { areas } from "@/constants/areas/AreaConstants";

export function areaBySlug(slug) {
  return areas.find((area) => area.slug === slug) ?? null;
}

export function areaByCity(city) {
  if (!city) return null;
  const needle = city.trim().toLowerCase();
  return areas.find((area) => area.name.toLowerCase() === needle) ?? null;
}
