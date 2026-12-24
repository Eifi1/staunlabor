/**
 * The fuel cell's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the cell, its curve, the flame beside the cell and the
 * two ways to the wheel, every equation explained; the measured cell's 0.61 V at 6 A;
 * its most power; what less and what more current would do; a short circuit; twenty
 * cells; the check cases' "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no molecule moves by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FuelcellPage, FuelcellPreview } from "./fuelcell-page";

const W = E.fuelcell;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: what the lamp gets, and what another current would do. */
const status = () => screen.getAllByRole("status").find((element) => / A/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const runs = (a: string, v: string, w: string, share: string) => fill(S.runs, { a, v, w, share });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("power from hydrogen without a fire", () => {
  it("draws the cell, the curve, the flame and the ways, every equation explained", async () => {
    renderWithProviders(<FuelcellPage />);
    await scene();
    for (const name of [W.view_chart, W.view_split]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // In the background, which is folded until the reader opens it.
    expect(screen.getByLabelText(W.view_ways)).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(`${runs("6.0", "0.61", "3.7", "41")} ${fill(S.under, { peak: "14.7" })}`);
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
  });

  it("goes to the most power, says when the current is too much, and back to the measured cell", async () => {
    renderWithProviders(<FuelcellPage />);
    await scene();
    press(W.play.to_peak);
    expect(status()).toBe(`${runs("14.7", "0.39", "5.7", "26")} ${S.peak}`);
    setSlider(W.play.current, 17);
    expect(status()).toContain(fill(S.over, { peak: "14.7" }));
    press(W.play.to_measured);
    expect(status()).toContain(runs("6.0", "0.61", "3.7", "41"));
  });

  it("is short-circuited behind a thick skin at the most current", async () => {
    renderWithProviders(<FuelcellPage />);
    await scene();
    setSlider(W.play.current, 17);
    setSlider(W.play.skin, 60);
    expect(status()).toBe(fill(S.short, { a: "11.6" }));
  });

  it("adds the voltages of twenty cells in a row", async () => {
    renderWithProviders(<FuelcellPage />);
    await scene();
    setSlider(W.play.cells, 20);
    expect(status()).toContain(runs("6.0", "0.61", "73.6", "41"));
    expect(screen.getByText(fill(W.scene.stack, { cells: "20" }))).toBeInTheDocument();
  });

  it("sets up the check of the most power", async () => {
    renderWithProviders(<FuelcellPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(status()).toBe(`${runs("14.7", "0.39", "5.7", "26")} ${S.peak}`);
  });

  it("shows only the cell in the preview", async () => {
    renderWithProviders(<FuelcellPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
