/**
 * The page of the metal that current sets free, on the real engine's defaults (`src/test/experiments.ts`): the drawings and
 * every equation explained; a modern cell's 14.4 kWh; the carbon nearer and farther than usual; the poorest and the best
 * setting; a whole day at once; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AluminiumPage, AluminiumPreview } from "./aluminium-page";

const W = E.aluminium;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: it begins as the sentence about a kilogram does. */
const status = () => {
  const opening = S.energy.split("{{")[0];
  return screen.getAllByRole("status").find((element) => element.textContent?.startsWith(opening))?.textContent;
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_cell });
const energy = (kwh: string, heat: string) => fill(S.energy, { kwh, heat });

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

describe("the metal that current sets free", () => {
  it("draws the cell, the energy and the cans, every equation explained, at a modern cell's 14.4 kWh", async () => {
    renderWithProviders(<AluminiumPage />);
    await scene();
    expect(screen.getByRole("img", { name: W.view_energy })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_cans })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(`${energy("14.4", "58")} ${S.usual}`);
    expect(screen.getByText(fill(W.cans.old, { cans: "37" }))).toBeInTheDocument();
  });

  it("says when the carbon hangs nearer or farther than usual", async () => {
    renderWithProviders(<AluminiumPage />);
    await scene();
    setSlider(W.play.gap, 3.5);
    expect(status()).toBe(`${energy("13.2", "55")} ${S.near}`);
    setSlider(W.play.gap, 4);
    expect(status()).toContain(S.usual);
    setSlider(W.play.gap, 6);
    expect(status()).toBe(`${energy("16.3", "63")} ${S.far}`);
    setSlider(W.play.yield, 70);
    expect(status()).toBe(`${energy("22.1", "73")} ${S.far}`);
  });

  it("goes straight to a day's 2295 kg, and starts again", async () => {
    renderWithProviders(<AluminiumPage />);
    const drawing = await scene();
    expect(drawing).toHaveTextContent("0.0 h · 0 kg Al");
    press(W.play.day);
    expect(drawing.textContent?.replace(/\D/g, "")).toContain("2295");
    expect(screen.getByRole("button", { name: W.play.day })).toBeDisabled();
    press("Start again");
    expect(drawing).toHaveTextContent("0.0 h · 0 kg Al");
  });

  it("sets up the check of the carbon a centimetre nearer", async () => {
    renderWithProviders(<AluminiumPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[2]));
    expect(status()).toContain(energy("13.2", "55"));
  });

  it("shows only the cell in the preview", async () => {
    renderWithProviders(<AluminiumPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
