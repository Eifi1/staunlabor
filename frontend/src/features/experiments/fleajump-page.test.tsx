/**
 * The page of the flea that draws a spring against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; no word of the outcome before the jump; the spring wins at
 * the start, a long push does without it, and too short a time does not load it; the check cases' "Set it up"; the preview; and
 * the moments of the run.
 *
 * Read for a reader who asked for reduced motion, for whom the outcome stands at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FleajumpPage, FleajumpPreview } from "./fleajump-page";
import { momentOf, RUN_S } from "./fleajump-views";
import { figures } from "./simulate/fleajump";

const X = E.fleajump;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const flight = () => screen.findByRole("img", { name: X.view_flight });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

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

describe("the flea that draws a spring", () => {
  it("draws both fleas, every equation explained, and says nothing of who wins", async () => {
    renderWithProviders(<FleajumpPage />);
    await flight();
    expect(screen.getByRole("img", { name: X.view_push })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(P.status.before);
  });

  it("lets the flea with the spring win", async () => {
    renderWithProviders(<FleajumpPage />);
    await flight();
    go();
    await says(fill(P.status.with, { spring: "1.30", muscle: "0.59" }));
  });

  it("waits again after a change, and needs no spring once the push is ten millimetres long", async () => {
    renderWithProviders(<FleajumpPage />);
    await flight();
    go();
    setSlider(P.push, "10");
    await says(P.status.before);
    go();
    await says(fill(P.status.without, { spring: "1.30", muscle: "1.31" }));
  });

  it("says when the spring cannot be loaded in time", async () => {
    renderWithProviders(<FleajumpPage />);
    await flight();
    setSlider(P.load, "10");
    go();
    await says(fill(P.status.short, { load: "10", need: "563", most: "500" }));
  });

  it("sets up the rabbit flea's push", async () => {
    renderWithProviders(<FleajumpPage />);
    await flight();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.push)).toMatch(/^0\.37\b/));
    expect(sliderText(P.speed)).toMatch(/^1\.00\b/);
  });

  it("previews the jumps, no controls", async () => {
    renderWithProviders(<FleajumpPreview paused />);
    expect(await flight()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("loads the spring, empties it during the push, and lands both fleas at the end", () => {
    const shown = figures({
      speed_m_s: 1.3,
      push_mm: 0.91,
      load_ms: 100,
      muscle_w_kg: 500,
      share: 0.15,
      angle_deg: 39,
      mass_mg: 0.7,
      air: true,
    });
    expect(momentOf(shown, null)).toEqual({ part: "before", stored: 0, push_ms: 0, flight_s: 0 });
    expect(momentOf(shown, 0.6)).toMatchObject({ part: "load", stored: 0.5 });
    expect(momentOf(shown, 1.2)).toMatchObject({ part: "push", stored: 1, push_ms: 0 });
    expect(momentOf(shown, 2.7)).toMatchObject({ part: "push", stored: 0 });
    expect(momentOf(shown, RUN_S - 0.1).part).toBe("flight");
    const end = momentOf(shown, RUN_S);
    expect(end.part).toBe("done");
    expect(end.flight_s).toBeCloseTo(shown.spring.time_s, 9);
  });
});
