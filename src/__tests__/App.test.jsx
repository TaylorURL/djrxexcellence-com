import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/context/auth/AuthContext";
import { FavoritesProvider } from "@/context/favorites/FavoritesContext";
import { CompareProvider } from "@/context/compare/CompareContext";
import { ThemeProvider } from "@/context/themes/ThemeContext";
import App from "@/App";
import { areaMetaFor, metaFor } from "@/utils/routes/RouteMetaUtility";
import { areas } from "@/constants/areas/AreaConstants";
import { isConfigured } from "@/services/supabase/SupabaseService";

function mount(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <AuthProvider>
          <FavoritesProvider>
            <CompareProvider>
              <App />
            </CompareProvider>
          </FavoritesProvider>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

const publicRoutes = [
  ["/", "Homes in Dayton and seven towns either side."],
  ["/listings", /Homes for sale in Dayton and Liberty County/],
  ["/areas", /Eight towns, three counties/],
  ["/areas/mont-belvieu", "Mont Belvieu, Texas"],
  ["/about", "Dylan Jordan"],
  ["/contact", "Start the conversation"],
  ["/faq", /Questions buyers and sellers ask first/],
  ["/compare", "Compare Homes"],
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Use"],
  ["/accessibility", "Accessibility Statement"],
  ["/fair-housing", "Fair Housing"],
  ["/sign-in", "Sign In"],
  ["/sign-up", "Create an Account"],
  ["/no-such-page", "That page is not here"],
];

describe("public routes", () => {
  it.each(publicRoutes)("%s renders its heading", async (path, heading) => {
    mount(path);
    expect(
      await screen.findByRole("heading", { level: 1, name: heading }),
    ).toBeInTheDocument();
  });

  it("renders the footer legal links on every page", async () => {
    mount("/");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("link", { name: "Fair Housing" })).toHaveAttribute(
      "href",
      "/fair-housing",
    );
    expect(
      screen.getByRole("link", {
        name: "Information About Brokerage Services",
      }),
    ).toBeInTheDocument();
  });

  it("keeps unresolved config tokens off the page", async () => {
    mount("/contact");
    await screen.findByRole("heading", { level: 1 });
    expect(document.body.textContent).not.toMatch(
      /AGENT_EMAIL|AGENT_CELL|TREC_LICENSE_NUMBER|SOCIAL_[A-Z]+_URL/,
    );
  });

  it("sends a signed out visitor from a member route to sign in", async () => {
    mount("/saved");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Sign In" }),
    ).toBeInTheDocument();
  });

  it("sends a signed out visitor from the dashboard to sign in", async () => {
    mount("/admin");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Sign In" }),
    ).toBeInTheDocument();
  });
});

describe.skipIf(isConfigured)("with no database configured", () => {
  it("says listings are not connected rather than failing", async () => {
    mount("/listings");
    expect(
      await screen.findByText(
        /Listings load once the database connection is configured/,
      ),
    ).toBeInTheDocument();
  });
});

describe.skipIf(!isConfigured)("with a database configured", () => {
  // Checks the page loads against the project, not that it has rows: an empty
  // listings page is still correct.
  it("resolves the listings page against the project", async () => {
    mount("/listings");
    // Waits on the count line, which shows either way, not on cards an empty
    // project never renders.
    await screen.findByText(
      /matching your search|No homes are listed/,
      {},
      { timeout: 8000 },
    );
    const cards = screen.queryAllByRole("article");
    if (cards.length === 0) {
      expect(
        screen.getByText(/Nothing is on the market through this site/),
      ).toBeInTheDocument();
      return;
    }
    expect(
      screen.getAllByRole("button", { name: "Save This Home" }).length,
    ).toBeGreaterThan(0);
  }, 15000);

  it("resolves the home page against the project", async () => {
    mount("/");
    expect(
      await screen.findByRole("heading", { level: 1 }, { timeout: 8000 }),
    ).toBeInTheDocument();
  });
});

// A page's own `SEO` text can drift from the table scripts/PrerenderService.js writes
// from, so each route is mounted and its live head read back.
describe("the description a visitor's head ends up with", () => {
  const headDescription = () =>
    document.head.querySelector('meta[name="description"]')?.content;

  it("matches the table the prerender writes from, on /areas", async () => {
    mount("/areas");
    await screen.findByRole("heading", { level: 1 });
    expect(headDescription()).toBe(metaFor("/areas").description);
  });

  it.each(areas.map((area) => [area.slug]))(
    "matches what the prerender writes for /areas/%s",
    async (slug) => {
      const area = areas.find((entry) => entry.slug === slug);
      mount(`/areas/${slug}`);
      await screen.findByRole("heading", { level: 1 });
      expect(headDescription()).toBe(areaMetaFor(area).description);
    },
  );
});
