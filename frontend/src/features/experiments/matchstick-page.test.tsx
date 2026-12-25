/**
 * The page of the match and its strip against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; one stroke that lights on the strip and not beside
 * it; the stroke that has to be faster; a strip that is no help; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the finished stroke stands, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MatchstickPage, MatchstickPreview } from "./matchstick-page";

const X = E.matchstick;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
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

describe("the match and its strip", () => {
  it("draws the stroke, the chart and the trick, every equation explained, burning on the strip", async () => {
    renderWithProviders(<MatchstickPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(filled(S.lights, { hot: "144", need: "100", speed: "0.42" }));
    expect(status()).toContain(filled(S.assumed, { need: "100" }));
  });

  it("does not light the same match with the same stroke beside the strip, and lights a strike-anywhere one", async () => {
    renderWithProviders(<MatchstickPage />);
    await scene();
    pick(X.play.pair_sandpaper);
    expect(status()).toContain(filled(S.none, { hot: "144", need: "180", speed: "1.64" }));
    expect(screen.queryByRole("textbox", { name: `${X.play.strip_c} (°C)` })).not.toBeInTheDocument();
    pick(X.play.pair_anywhere);
    expect(status()).toContain(filled(S.lights, { hot: "144", need: "120", speed: "0.65" }));
  });

  it("lights the head alone with a stroke fast enough", async () => {
    renderWithProviders(<MatchstickPage />);
    await scene();
    pick(X.play.pair_sandpaper);
    typeIn(`${X.play.speed_m_s} (m/s)`, "4");
    expect(status()).toContain(filled(S.lights, { hot: "271", need: "180", speed: "1.64" }));
  });

  it("has no use for a strip that lowers nothing", async () => {
    renderWithProviders(<MatchstickPage />);
    await scene();
    typeIn(`${X.play.strip_c} (°C)`, "180");
    expect(status()).toContain(filled(S.none, { hot: "144", need: "180", speed: "1.64" }));
  });

  it("sets up the fastest stroke on a single spot", async () => {
    renderWithProviders(<MatchstickPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(X.play.speed_m_s)).toMatch(/^5\b/);
    expect(sliderText(X.play.spots)).toMatch(/^1\b/);
  });

  it("previews the stroke, no controls", async () => {
    renderWithProviders(<MatchstickPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
