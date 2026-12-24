/**
 * The page of the pipe that beats copper, against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the hot end raised until
 * the pipe runs dry; the thin pipe; the water that goes round; the check cases' "Set it up"; and the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so the page waits for a press; frames are stepped
 * by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeatpipePage, HeatpipePreview } from "./heatpipe-page";

const W = E.heatpipe;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
/** Where the water's dots stand. */
const water = async () => (await scene()).querySelector('path[d*="h0"]')?.getAttribute("d");
const START = fill(S.wet, { heat: "40", limit: "63", pipe: "1.6", rod: "334" });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (n: number) => {
    for (let i = 0; i < n; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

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

describe("the pipe that beats copper", () => {
  it("draws the pipe, the two differences and both charts, every equation explained", async () => {
    renderWithProviders(<HeatpipePage />);
    await scene();
    for (const name of [W.view_drop, W.view_limit, W.view_measured]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toContain(START);
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("runs dry as the hot end is raised past 28 degrees", async () => {
    renderWithProviders(<HeatpipePage />);
    await scene();
    setSlider(W.play.tilt, 27);
    expect(statuses()).toContain(fill(S.wet, { heat: "40", limit: "41", pipe: "1.6", rod: "334" }));
    setSlider(W.play.tilt, 30);
    expect(statuses()).toContain(fill(S.dry, { heat: "40", limit: "38" }));
    press(W.play.positions.above);
    expect(statuses()).toContain(fill(S.dry, { heat: "40", limit: "14" }));
    press(W.play.positions.below);
    expect(statuses()).toContain(fill(S.wet, { heat: "40", limit: "113", pipe: "1.6", rod: "334" }));
    press(W.play.positions.level);
    expect(statuses()).toContain(START);
  });

  it("carries less through the thin pipe", async () => {
    renderWithProviders(<HeatpipePage />);
    await scene();
    press(W.play.pipes.thin);
    expect(statuses()).toContain(fill(S.dry, { heat: "40", limit: "29" }));
  });

  it("lets the water go round in the preview, five frames of it", async () => {
    const run = frames();
    renderWithProviders(<HeatpipePreview paused={false} />);
    const before = await water();
    run(5);
    expect(before).toBeTruthy();
    expect(await water()).not.toBe(before);
  });

  it("sets up the thin pipe with its hot end on top", async () => {
    renderWithProviders(<HeatpipePage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[3]));
    expect(statuses()).toContain(fill(S.wet, { heat: "5", limit: "5", pipe: "0.4", rod: "89" }));
  });

  it("shows only the pipe in the preview", async () => {
    renderWithProviders(<HeatpipePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
