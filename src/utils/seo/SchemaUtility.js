import {
  agent,
  agentEmail,
  brokerage,
  contactPhone,
  market,
  officePhone,
  siteUrl,
  socialLinks,
} from "@/constants/site/SiteConfig";

const postalAddress = {
  "@type": "PostalAddress",
  streetAddress: brokerage.street,
  addressLocality: brokerage.city,
  addressRegion: brokerage.state,
  postalCode: brokerage.zip,
  addressCountry: "US",
};

export function publisherSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": `${siteUrl}/#organization`,
    name: `${agent.name}, ${brokerage.name}`,
    legalName: brokerage.name,
    url: siteUrl,
    logo: `${siteUrl}/icon-512.png`,
    image: `${siteUrl}/social-card.png`,
    telephone: officePhone,
    ...(agentEmail ? { email: agentEmail } : {}),
    address: postalAddress,
    areaServed: market.areas.map((area) => ({
      "@type": "City",
      name: `${area}, ${brokerage.state}`,
    })),
    parentOrganization: {
      "@type": "Organization",
      name: brokerage.name,
    },
    ...(socialLinks.length
      ? { sameAs: socialLinks.map((entry) => entry.url) }
      : {}),
  };
}

export function agentSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteUrl}/#agent`,
    name: agent.name,
    jobTitle: agent.title,
    url: siteUrl,
    image: `${siteUrl}${agent.headshot}`,
    telephone: contactPhone,
    ...(agentEmail ? { email: agentEmail } : {}),
    address: postalAddress,
    worksFor: { "@id": `${siteUrl}/#organization` },
    ...(socialLinks.length
      ? { sameAs: socialLinks.map((entry) => entry.url) }
      : {}),
  };
}

export function breadcrumbSchema(trail) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${siteUrl}${crumb.path}`,
    })),
  };
}

/* Each property_type maps to the narrowest true schema.org type, so land is
   not marked up as a house. Unknown types fall back to Residence. */
const LISTING_TYPES = {
  single_family: "SingleFamilyResidence",
  townhouse: "House",
  condo: "Apartment",
  multi_family: "ApartmentComplex",
  land: "Place",
  farm_ranch: "Place",
  commercial: "Place",
};

// A page that lists one property: the price belongs to the listing, and the
// address and rooms to the property it is about.
export function listingSchema(listing, imageUrls = []) {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.title,
    url: `${siteUrl}/listings/${listing.slug}`,
    ...(imageUrls.length ? { image: imageUrls } : {}),
    ...(listing.description ? { description: listing.description } : {}),
    ...(listing.published_at ? { datePosted: listing.published_at } : {}),
    about: propertySchema(listing),
    ...(listing.price
      ? {
          offers: {
            "@type": "Offer",
            price: listing.price,
            priceCurrency: "USD",
            availability:
              listing.status === "active"
                ? "https://schema.org/InStock"
                : "https://schema.org/SoldOut",
            seller: { "@id": `${siteUrl}/#agent` },
          },
        }
      : {}),
  };
}

function propertySchema(listing) {
  return {
    "@type": LISTING_TYPES[listing.property_type] ?? "Residence",
    name: listing.street_address,
    address: {
      "@type": "PostalAddress",
      streetAddress: listing.street_address,
      addressLocality: listing.city,
      addressRegion: listing.state,
      postalCode: listing.zip,
      addressCountry: "US",
    },
    ...(listing.latitude && listing.longitude
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: listing.latitude,
            longitude: listing.longitude,
          },
        }
      : {}),
    ...(listing.beds ? { numberOfBedrooms: listing.beds } : {}),
    ...(listing.baths ? { numberOfBathroomsTotal: listing.baths } : {}),
    ...(listing.square_feet
      ? {
          floorSize: {
            "@type": "QuantitativeValue",
            value: listing.square_feet,
            unitCode: "FTK",
          },
        }
      : {}),
    ...(listing.year_built ? { yearBuilt: listing.year_built } : {}),
  };
}

export function faqSchema(entries) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
