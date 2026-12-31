import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Hero from "@/views/home/parts/Hero";
import { areas } from "@/constants/areas/AreaConstants";
import { SEARCH_HINT } from "@/utils/listings/ListingFilterUtility";

describe("the hero", () => {
  function mount() {
    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    );
  }

  // The field is the only thing telling a visitor what it matches on, so the
  // placeholder names each column fetchListings puts the term through.
  it("says what the search field searches", () => {
    mount();
    const field = screen.getByPlaceholderText(SEARCH_HINT);
    expect(field).toBeInTheDocument();
    for (const column of ["address", "city", "zip", "mls"]) {
      expect(SEARCH_HINT.toLowerCase()).toContain(column);
    }
  });

  it("offers one search and one button, not the whole filter set", () => {
    mount();
    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("puts the agent above the fold", () => {
    mount();
    expect(screen.getByAltText(/Dylan Jordan/)).toBeInTheDocument();
  });

  it("offers every town as a way in", () => {
    mount();
    for (const area of areas) {
      expect(screen.getByRole("link", { name: area.name })).toHaveAttribute(
        "href",
        `/listings?city=${encodeURIComponent(area.name)}`,
      );
    }
  });
});
