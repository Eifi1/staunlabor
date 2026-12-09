/**
 * The unit stands behind the number (Marcel, 2026-12-09), and a screen reader
 * still hears it: the kit names a suffix field "τ (s)" since 0.72.1. In 0.72.0
 * the visible suffix was hidden from it and the name was "τ" alone, so a
 * reader of the Laplace lesson heard numbers without units.
 */
import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/render";
import { NumberField } from "./number-field";

function field(props: Partial<Parameters<typeof NumberField>[0]> = {}) {
  renderWithProviders(<NumberField label="τ" unit="s" value={0.0318} digits={4} onCommit={vi.fn()} {...props} />);
}

describe("NumberField", () => {
  it("names the unit behind the number to a screen reader", () => {
    field();
    expect(screen.getByRole("textbox", { name: "τ (s)" })).toBeInTheDocument();
  });

  it("names a field without a unit by its label alone, not with empty brackets", () => {
    field({ label: "D", unit: "" });
    expect(screen.getByRole("textbox", { name: "D" })).toBeInTheDocument();
  });
});
