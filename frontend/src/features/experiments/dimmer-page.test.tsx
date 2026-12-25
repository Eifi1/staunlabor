/**
 * The page of the light in slices against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; half of the wave blocked, a quarter, nothing and all; the end blocked instead of
 * the beginning; a lamp without a lag; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the wave stands, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DimmerPage, DimmerPreview } from "./dimmer-page";

const X = E.dimmer;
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

describe("the light in slices", () => {
  it("draws the wave, the chart and the slices, every equation explained, half the power for half the time", async () => {
    renderWithProviders(<DimmerPage />);
    await scene();
    for (const name of [X.view_chart, X.view_slices]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.leading, { ms: "5.00", pct: "50.0" }));
    expect(status()).toContain(filled(S.swings, { pct: "29" }));
  });

  it("lets 90.9 % through with a quarter of the time blocked, at whichever end", async () => {
    renderWithProviders(<DimmerPage />);
    await scene();
    typeIn(`${X.play.blocked} (ms)`, "2.5");
    expect(status()).toContain(filled(S.leading, { ms: "2.50", pct: "90.9" }));
    pick(X.play.edge_trailing);
    expect(status()).toContain(filled(S.trailing, { ms: "2.50", pct: "90.9" }));
  });

  it("goes out a hundred times a second without a lag", async () => {
    renderWithProviders(<DimmerPage />);
    await scene();
    pick(X.play.lamps_quick);
    expect(sliderText(X.play.lag)).toMatch(/^0\b/);
    expect(status()).toContain(S.out);
  });

  it("says so when nothing or all of the wave is blocked", async () => {
    renderWithProviders(<DimmerPage />);
    await scene();
    typeIn(`${X.play.blocked} (ms)`, "0");
    expect(status()).toContain(S.full);
    typeIn(`${X.play.blocked} (ms)`, "10");
    expect(status()).toContain(S.none);
  });

  it("sets up the application note's two ends of the dial", async () => {
    renderWithProviders(<DimmerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(filled(S.leading, { ms: "1.67", pct: "97.1" }));
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(filled(S.leading, { ms: "8.33", pct: "2.9" }));
  });

  it("previews the dial, no controls", async () => {
    renderWithProviders(<DimmerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
