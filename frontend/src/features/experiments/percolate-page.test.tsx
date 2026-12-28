/**
 * The page of the water in the layer against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the layer that holds at 59 % and leaks at 60 %; no pore and no grain; a new draw; the water
 * let in, at once and step by step; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PercolatePage, PercolatePreview } from "./percolate-page";
import { figures, layer, soak, stream, type Setup } from "./simulate/percolate";

const X = E.percolate;
const S = X.play.status;
const START: Setup = { open: 0.59, side: 40, seed: 888 };
const OPEN = X.play.open;
const STUCK = { wet: 394, pores: 942, depth: 27, side: 40 };
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, String(value)), line);
/** The line for a layer that has taken all its water. */
const settled = (setup: Setup) => {
  const cells = layer(setup);
  const wet = soak(setup.side, cells);
  const whole = figures(setup.side, cells, wet, stream(setup.side, cells));
  const count = (value: number) => value.toLocaleString("en-US");
  const pores = cells.filter(Boolean).length;
  const counts = { wet: count(Math.round(whole.wet * pores)), pores: count(pores) };
  return wet.through
    ? fill(S.through, {
        ...counts,
        flowing: count(Math.round(whole.flowing * pores)),
        outflow: (100 * whole.outflow).toFixed(1),
      })
    : fill(S.stuck, { ...counts, depth: whole.depth, side: setup.side });
};
const drawing = () => screen.findByRole("img", { name: X.view_layer });
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

/** jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion, or did not. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the water in the layer", () => {
  it("stands stuck at 59 %, every equation explained", async () => {
    renderWithProviders(<PercolatePage />);
    await drawing();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, five check cases.
    expect(legends()).toHaveLength(8);
    await says(fill(S.stuck, STUCK));
  });

  it("leaks at 60 %, and lets everything or nothing through at the slider's ends", async () => {
    renderWithProviders(<PercolatePage />);
    await drawing();
    setSlider(OPEN, 60);
    await says(fill(S.through, { wet: 656, pores: 960, flowing: 351, outflow: "2.3" }));
    setSlider(OPEN, 100);
    await says(fill(S.through, { wet: "1,600", pores: "1,600", flowing: "1,600", outflow: "100.0" }));
    setSlider(OPEN, 0);
    await says(S.shut);
  });

  it("draws a new layer", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    renderWithProviders(<PercolatePage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.again })));
    await says(settled({ ...START, seed: 2_147_483_648 }));
  });

  it("is soaked at once for a reader without motion", async () => {
    renderWithProviders(<PercolatePage />);
    await drawing();
    for (const name of [PLAY.start, PLAY.restart]) {
      act(() => fireEvent.click(screen.getByRole("button", { name })));
      await says(fill(S.stuck, STUCK));
    }
  });

  it("lets the water in step by step until it goes no further", async () => {
    // Frames by hand, each a twentieth of a second.
    let frames: FrameRequestCallback[] = [];
    let now = 0;
    motion(false);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    renderWithProviders(<PercolatePage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
    await says(S.dry);
    // The layer takes its water in six seconds; however many frames the run loses at its start, after ten it has.
    for (let i = 0; i < 200; i += 1) {
      act(() => {
        now += 50;
        const due = frames;
        frames = [];
        due.forEach((frame) => frame(now));
      });
    }
    await says(fill(S.stuck, STUCK));
  }, 180_000);

  it("sets up the layer with a single grain", async () => {
    renderWithProviders(<PercolatePage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.through, { wet: 8, pores: 8, flowing: 8, outflow: "76.2" }));
  });

  it("previews the layer, no controls", async () => {
    renderWithProviders(<PercolatePreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
