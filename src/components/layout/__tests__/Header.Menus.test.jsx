import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/context/auth/AuthContext";
import { FavoritesProvider } from "@/context/favorites/FavoritesContext";
import Header from "@/components/layout/Header";
import { PANEL_ID } from "@/constants/navigation/HeaderNavConstants";
import { areas } from "@/constants/areas/AreaConstants";

const root = path.resolve(import.meta.dirname, "../../../..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

describe("header menus", () => {
  function mount() {
    render(
      <MemoryRouter>
        <AuthProvider>
          <FavoritesProvider>
            <Header />
          </FavoritesProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
  }

  function open(label) {
    mount();
    const trigger = screen.getByRole("button", { name: new RegExp(label) });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    return document.getElementById(PANEL_ID);
  }

  it("opens the buy panel onto the listing filters", () => {
    const panel = open("Buy");
    expect(
      within(panel).getByRole("link", { name: "All Listings" }),
    ).toHaveAttribute("href", "/listings");
    expect(
      within(panel).getByRole("link", { name: "Land and Acreage" }),
    ).toHaveAttribute("href", "/listings?type=land");
  });

  it("opens the sell panel onto the valuation section", () => {
    const panel = open("Sell");
    expect(
      within(panel).getByRole("link", { name: "What Your Home Is Worth" }),
    ).toHaveAttribute("href", "/#valuation");
  });

  it("lists every town in the areas panel", () => {
    const panel = open("Areas");
    for (const area of areas) {
      expect(
        within(panel).getByRole("link", { name: new RegExp(area.name) }),
      ).toHaveAttribute("href", `/areas/${area.slug}`);
    }
  });

  it("shows one panel at a time", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: /Buy/ }));
    fireEvent.click(screen.getByRole("button", { name: /Areas/ }));
    expect(screen.getByRole("button", { name: /Buy/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("button", { name: /Areas/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("closes on Escape", () => {
    mount();
    const trigger = screen.getByRole("button", { name: /Buy/ });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  // A panel anchored to its trigger has to be narrow enough that the rightmost
  // one still fits the window. This one spans the shell, so it cannot overflow.
  it("spans the page shell rather than hanging off a trigger", () => {
    const panel = open("Areas");
    expect(panel.className).toContain("inset-x-0");
    expect(panel.querySelector(".page-shell")).not.toBeNull();
  });

  // The art is imagery for the panel, not a symbol standing for a row, so it is
  // hidden from the accessibility tree rather than labelled.
  it("hides the panel artwork from a screen reader", () => {
    const panel = open("Buy");
    for (const image of panel.querySelectorAll("img")) {
      expect(image).toHaveAttribute("aria-hidden", "true");
      expect(image).toHaveAttribute("alt", "");
    }
  });
});

// vh ignores the phone's browser bars, so the panel's last rows would hide
// under the toolbar. dvh measures what is actually on screen.
describe("the open mobile nav fits the visible screen", () => {
  const css = read("src/styles/index.css");

  it("bounds the panel in dvh", () => {
    expect(css).toContain(
      "max-height: calc(100dvh - var(--banner-height) - var(--header-height))",
    );
  });

  it("bounds it in nothing else", () => {
    const rule = css.match(/\.mobile-nav-panel\s*\{[^}]*\}/s)[0];
    expect(rule.match(/max-height/g)).toHaveLength(1);
  });

  it("scrolls the panel rather than the page behind it", () => {
    expect(css).toMatch(
      /\.mobile-nav-panel\s*\{[^}]*overflow-y:\s*auto[^}]*overscroll-behavior:\s*contain/s,
    );
  });

  it("sets no height of its own at the call site", () => {
    const header = read("src/components/layout/Header.jsx");
    expect(header).toContain("mobile-nav-panel");
    expect(header).not.toMatch(/max-h-|maxHeight/);
  });
});
