/**
 * The page of what makes something tick against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the flasher, van der Pol's swing and the trick's
 * chart, every equation explained; 73 times a minute at first; dark with a weak battery, lit
 * with a small resistor, and stuck either way with both; pulses that lead and pulses that do
 * not; the round and the jerky swing; the check cases' "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so the flasher stands still and no frame has to
 * be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TickingPage, TickingPreview } from "./ticking-page";

const W = E.ticking;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' lines, each found by its whole text. */
const said = (line: string) => screen.getAllByRole("status").some((element) => element.textContent === line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const pulses = () => act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(W.play.pulses) })));
const TICKS = fill(S.ticks, { n: "73", dark: "0.52", lit: "0.30" });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the indicator and the heart", () => {
  it("draws the flasher, the swing and the trick, every equation explained, ticking 73 times a minute", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    for (const name of [W.view_swing, W.view_goals]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(said(TICKS)).toBe(true);
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
  });

  it("stays dark with a weak battery", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    setSlider(W.play.supply, 8);
    expect(said(fill(S.dark, { v: "8.0" }))).toBe(true);
  });

  it("keeps whichever state it is in where both can last", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    setSlider(W.play.supply, 5);
    setSlider(W.play.lower, 1);
    expect(said(S.both)).toBe(true);
    pulses();
    expect(said(S.both_pulses)).toBe(true);
  });

  it("is led by pulses quicker than its own beat and not by slower ones", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    pulses();
    expect(said(fill(S.led, { n: "90" }))).toBe(true);
    setSlider(W.play.pulse_rate, 60);
    expect(said(fill(S.mixed, { n: "90", own: "60" }))).toBe(true);
    pulses();
    expect(said(TICKS)).toBe(true);
  });

  it("pushes the lower threshold down before the upper one", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    setSlider(W.play.upper, 3);
    expect(sliderText(W.play.lower)).toMatch(/^2\.0\b/);
  });

  it("lets go van der Pol's swing round, jerky and without any drive", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    const start = "0.1";
    expect(said(fill(W.swing.status.arrived, { start, last: "2.01" }))).toBe(true);
    press(W.swing.round);
    expect(said(fill(W.swing.status.arrived, { start, last: "2.00" }))).toBe(true);
    press(W.swing.jerky);
    expect(said(fill(W.swing.status.arrived, { start, last: "2.02" }))).toBe(true);
    setSlider(W.swing.mu, 0);
    expect(said(fill(W.swing.status.free, { last: "0.10" }))).toBe(true);
    setSlider(W.swing.mu, 0.1);
    expect(said(fill(W.swing.status.growing, { last: "1.41", goal: "2.00" }))).toBe(true);
  });

  it("sets up the resistor that keeps the lamp lit, the pulses that lead and the jerky swing", async () => {
    renderWithProviders(<TickingPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[2]));
    expect(said(fill(S.lit, { v: "4.0" }))).toBe(true);
    act(() => fireEvent.click(cases[3]));
    expect(said(fill(S.led, { n: "90" }))).toBe(true);
    act(() => fireEvent.click(cases[4]));
    expect(sliderText(W.swing.mu)).toMatch(/^10\.0\b/);
  });

  it("shows only the flasher in the preview", async () => {
    renderWithProviders(<TickingPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
