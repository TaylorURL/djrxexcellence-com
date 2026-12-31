import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ShareBar from "@/views/listings/parts/ShareBar";

describe("ShareBar", () => {
  it("offers every channel with the listing URL encoded", () => {
    render(
      <MemoryRouter>
        <ShareBar
          url="https://djrxexcellence.com/listings/123-oak"
          title="123 Oak St"
        />
      </MemoryRouter>,
    );

    const encoded = encodeURIComponent(
      "https://djrxexcellence.com/listings/123-oak",
    );
    ["Facebook", "X", "LinkedIn", "WhatsApp", "Text Message", "Email"].forEach(
      (label) => {
        const link = screen.getByRole("link", { name: `Share on ${label}` });
        expect(link.getAttribute("href")).toContain(encoded);
      },
    );
    expect(
      screen.getByRole("button", { name: /Copy Link/ }),
    ).toBeInTheDocument();
  });
});
