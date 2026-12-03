import { describe, expect, it } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import {
  CompareProvider,
  COMPARE_LIMIT,
} from "@/context/compare/CompareContext";
import { useCompare } from "@/hooks/compare/useCompare";

function CompareProbe() {
  const { ids, count, isFull, toggle } = useCompare();
  return (
    <div>
      <p data-testid="count">{count}</p>
      <p data-testid="ids">{ids.join(",")}</p>
      <p data-testid="full">{String(isFull)}</p>
      {["a", "b", "c", "d", "e"].map((id) => (
        <button key={id} type="button" onClick={() => toggle(id)}>
          {id}
        </button>
      ))}
    </div>
  );
}

describe("CompareProvider", () => {
  it("stops adding past the limit and lets an existing pick come back out", () => {
    window.localStorage.clear();
    render(
      <CompareProvider>
        <CompareProbe />
      </CompareProvider>,
    );

    ["a", "b", "c", "d", "e"].forEach((id) => {
      act(() => {
        fireEvent.click(screen.getByRole("button", { name: id }));
      });
    });

    expect(screen.getByTestId("count").textContent).toBe(String(COMPARE_LIMIT));
    expect(screen.getByTestId("ids").textContent).toBe("a,b,c,d");
    expect(screen.getByTestId("full").textContent).toBe("true");

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "b" }));
    });
    expect(screen.getByTestId("ids").textContent).toBe("a,c,d");
  });
});
