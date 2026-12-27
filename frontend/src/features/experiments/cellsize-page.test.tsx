/**
 * Why cells are small, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * cell, the depth and the trick, every equation explained; the body cell fed; a football starving but for its skin; the widest
 * ball, thread and sheet; a slider; the cell let grow to its end; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so nine seconds of growing take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DepthChart } from "./cellsize-views";
import { figures } from "./simulate/cellsize";
import { CellsizePage, CellsizePreview } from "./cellsize-page";

const M = E.cellsize;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const STARVED = { way: "12 days", stock: "4.5 s", rim: "135 µm", share: "0.37" };

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the cell grow to its end; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 400 && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("why cells are small", () => {
  it("draws the cell, the depth and the trick, every equation explained, a body cell fed", async () => {
    renderWithProviders(<CellsizePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_depth })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(M.play.status.fed, { way: "4.1 ms", stock: "4.5 s" });
  });

  it("leaves a football nothing but its skin", async () => {
    renderWithProviders(<CellsizePage />);
    await scene();
    press(M.play.football);
    await says(M.play.status.starved_ball, STARVED);
  });

  it("finds the widest of every shape", async () => {
    renderWithProviders(<CellsizePage />);
    await scene();
    press(M.play.widest);
    await says(M.play.status.edge, { widest: "466 µm" });
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.sheet })));
    press(M.play.widest);
    await says(M.play.status.edge, { widest: "269 µm" });
  });

  it("answers a slider, and sets up a case", async () => {
    renderWithProviders(<CellsizePage />);
    await scene();
    setSlider(M.play.outside, "400");
    await says(M.play.status.fed, { way: "4.1 ms", stock: "18 s" });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(M.play.status.starved_ball, STARVED);
  });

  it("draws the pressure down to the middle at every width the run passes through", () => {
    // Widths between the whole numbers: the last sample must not end a rounding below the middle.
    const cell = { shape: "ball", use: 1, outside_mmhg: 100 } as const;
    for (let i = 0; i < 200; i++) {
      const wide = { ...cell, diameter_um: 1.1 * 1.03 ** i };
      const { unmount } = renderWithProviders(<DepthChart cell={wide} f={figures(wide)} />);
      expect(screen.getByRole("img", { name: M.view_depth })).toBeInTheDocument();
      unmount();
    }
  });

  it("stops growing when the reader goes to the width's field", async () => {
    renderWithProviders(<CellsizePage />);
    await scene();
    press("Start");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    fireEvent.focus(screen.getByRole("textbox", { name: `${M.play.diameter} (µm)` }));
    expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument();
  });

  it("lets the cell grow as wide as a football", async () => {
    renderWithProviders(<CellsizePage />);
    await scene();
    press("Start");
    runOut();
    await says(M.play.status.starved_ball, STARVED);
  }, 60_000);

  it("previews the growing cell, no controls", async () => {
    renderWithProviders(<CellsizePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
