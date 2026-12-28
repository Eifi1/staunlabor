/**
 * The leaning coin, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the scene, the lean
 * over time and the trick's chart, every equation explained; every line of the status with a setting that gives it; the time by hand, the
 * run in slow motion, a check's "Set it up", the preview.
 *
 * Mostly read for a reader who asked for reduced motion, for whom the run is at its end at once: no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeaningcoinPage, LeaningcoinPreview } from "./leaningcoin-page";

const X = E.leaningcoin;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

describe("the leaning coin", () => {
  it("draws the coin, its lean and the bends, every equation explained, and holds the coin ready", async () => {
    renderWithProviders(<LeaningcoinPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_lean })).toHaveTextContent(X.lean.rail);
    expect(screen.getByRole("img", { name: X.view_bends })).toHaveTextContent("44 cm");
    // Four in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.ready, { lean: "5.0", speed: "0.50" });
  });

  it("runs to its end at once for a reader who asked for reduced motion, and is held ready again", async () => {
    renderWithProviders(<LeaningcoinPage />);
    await scene();
    press(P.roll);
    says(P.status.over, { time: "6.0", lean: "38.5", turns: "12.3" });
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says(P.status.ready, { lean: "5.0", speed: "0.50" });
  });

  it("shows any moment of the run by the time's slider: a bend, and almost straight at first", async () => {
    renderWithProviders(<LeaningcoinPage />);
    await scene();
    setSlider(P.time, 3);
    says(P.status.bend, { lean: "23.7", radius: "2.4", turns: "1.8" });
    setSlider(P.time, 0);
    says(P.status.straight, { lean: "5.0" });
    // A changed coin is a new try.
    setSlider(P.lean_deg, 10);
    says(P.status.ready, { lean: "10.0", speed: "0.50" });
  });

  it("goes down when it sets off too slowly, and says beforehand that the speed is too low", async () => {
    renderWithProviders(<LeaningcoinPage />);
    await scene();
    setSlider(P.speed_m_s, 0.05);
    says(P.status.ready_slow, { lean: "5.0", speed: "0.05", upright: "0.23" });
    press(P.roll);
    says(P.status.down, { time: "0.2", lean: "80.0", turns: "0.3" });
  });

  it("sets up the check's coin, held ready", async () => {
    renderWithProviders(<LeaningcoinPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    says(P.status.ready, { lean: "0.5", speed: "0.50" });
    expect(sliderText(P.slowing_1_s)).toMatch(/^0\.00/);
  });

  it("holds still once the reader is in the field of the time, so that nothing writes over what he types", async () => {
    renderWithProviders(<LeaningcoinPage />);
    await scene();
    setSlider(P.time, 1);
    press(DEFAULT_PLAY_CONTROLS_LABELS.run);
    expect(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.pause })).toBeInTheDocument();
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: `${P.time} (s)` })));
    expect(screen.queryByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.pause })).not.toBeInTheDocument();
  });

  it("previews the run, no controls", async () => {
    renderWithProviders(<LeaningcoinPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
