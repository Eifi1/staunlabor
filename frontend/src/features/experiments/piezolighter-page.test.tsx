/**
 * The page of the spark from a crystal against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the hammer's spark and the thumb's none; a gap too
 * narrow for the gas and one too wide for the hammer; a rod pressed harder than the source backs; the check cases' "Set it
 * up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the finished strike stands, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PiezolighterPage, PiezolighterPreview } from "./piezolighter-page";

const X = E.piezolighter;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the spark from a crystal", () => {
  it("draws the igniter, the chart and the trick, every equation explained, a spark at 751 N", async () => {
    renderWithProviders(<PiezolighterPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.lights, { newton: "751", energy: "0.63", least: "0.25" }));
  });

  it("has no spark under the thumb alone, and the hammer's force again afterwards", async () => {
    renderWithProviders(<PiezolighterPage />);
    await scene();
    typeIn(`${X.play.force_n} (N)`, "1200");
    pick(X.play.by_thumb);
    expect(sliderText(X.play.force_n)).toMatch(/^10\b/);
    expect(status()).toContain(filled(S.none, { volts: "0.12", need: "9.0", newton: "751" }));
    pick(X.play.by_hammer);
    expect(status()).toContain(filled(S.lights, { newton: "751", energy: "0.63", least: "0.25" }));
  });

  it("sparks too weakly over a millimetre and not at all over five", async () => {
    renderWithProviders(<PiezolighterPage />);
    await scene();
    typeIn(`${X.play.gap_mm} (mm)`, "1");
    expect(status()).toContain(filled(S.weak, { newton: "250", energy: "0.07", least: "0.25" }));
    typeIn(`${X.play.gap_mm} (mm)`, "5");
    // A gap over four digits of newtons: the locale's thousands mark is left out of the comparison.
    expect(status().replace(/(\d)\D?(\d{3}) N/, "$1$2 N")).toContain(
      filled(S.none, { volts: "12.0", need: "15.0", newton: "1251" }),
    );
  });

  it("says where its source no longer backs it", async () => {
    renderWithProviders(<PiezolighterPage />);
    await scene();
    expect(status()).not.toContain(filled(S.beyond, { stress: "80", straight: "50" }));
    typeIn(`${X.play.diameter_mm} (mm)`, "4");
    expect(status()).toContain(filled(S.beyond, { stress: "80", straight: "50" }));
  });

  it("sets up the thumb on the rod", async () => {
    renderWithProviders(<PiezolighterPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: X.play.by_thumb })).toBeChecked();
  });

  it("previews the strike, no controls", async () => {
    renderWithProviders(<PiezolighterPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
