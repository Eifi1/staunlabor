/**
 * The island with an endless shore, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the bare triangle, every equation explained; one step after the other, and the run; every line of the status with a setting that
 * gives it; the lens, which shows the same tip again; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the bumps grow without waiting.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KochislandPage, KochislandPreview } from "./kochisland-page";

const K = E.kochisland;
const P = K.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const island = () => screen.findByRole("img", { name: K.view_island });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const outline = (id: string) => screen.getByTestId(id).getAttribute("d") ?? "";
const corners = (id: string) => outline(id).split("L").length;
const drawnLength = () => plain(screen.getByTestId("length").textContent ?? "");

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets so many frames of a tenth of a second go by. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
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

describe("the island with an endless shore", () => {
  it("opens with the bare triangle, its chart and the plant, every equation explained", async () => {
    renderWithProviders(<KochislandPage />);
    await island();
    says(fill(P.status.start, { edge: "60.0 mm" }));
    // Three sides, each with its two ends.
    expect(corners("shore")).toBe(6);
    expect(screen.getByTestId("growth-shore")).toBeInTheDocument();
    expect(screen.getByTestId("plant")).toBeInTheDocument();
    // Four in the model, one in how it is computed, two in the trick, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("sets bumps on step by step, and tells the shore's length", async () => {
    renderWithProviders(<KochislandPage />);
    await island();
    press(P.one);
    says(fill(P.status.drawn, { n: "1", edge: "80.0 mm", growth: "33.3" }));
    expect(corners("shore")).toBe(3 * 5);
    for (let i = 0; i < 4; i++) press(P.one);
    says(fill(P.status.drawn, { n: "5", edge: "253 mm", growth: "33.3" }));
    expect(drawnLength()).toBe("253 mm");
    expect(corners("shore")).toBe(3 * 1025);
  });

  it("grows the bumps while it runs, stops at a typed step, and starts over", async () => {
    renderWithProviders(<KochislandPage />);
    await island();
    press(PLAY.start);
    run(6);
    const low = outline("shore");
    run(3);
    expect(outline("shore")).not.toEqual(low);
    setSlider(P.steps, 3);
    const three = outline("shore");
    run(5);
    expect(outline("shore")).toEqual(three);
    press(PLAY.restart);
    run(1);
    expect(corners("shore")).toBeLessThanOrEqual(3 * 5);
  });

  it("says what the shore does at every setting", async () => {
    renderWithProviders(<KochislandPage />);
    await island();
    setSlider(P.steps, 17);
    says(fill(P.status.fine, { n: "17", edge: "7.98 m", piece: "0.155 nm" }));
    setSlider(P.steps, 18);
    says(fill(P.status.atom, { n: "18", edge: "10.6 m", piece: "0.0516 nm" }));
    setSlider(P.steps, 80);
    says(fill(P.status.atom, { n: "80", edge: "593,267 km", piece: "1.35·10⁻⁴⁰ m" }));
    expect(screen.getByRole("button", { name: P.one })).toBeDisabled();
    setSlider(P.bend, 0);
    says(fill(P.status.flat, { n: "80", edge: "60.0 mm" }));
  });

  it("shows the same tip again under the lens, and a smooth one below the last step", async () => {
    renderWithProviders(<KochislandPage />);
    await island();
    setSlider(P.steps, 8);
    const once = outline("tip");
    setSlider(P.zoom, 3);
    expect(outline("tip")).toEqual(once);
    setSlider(P.zoom, 8);
    // Two bare sides.
    expect(corners("tip")).toBe(4);
  });

  it("sets up a case", async () => {
    renderWithProviders(<KochislandPage />);
    await island();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => says(fill(P.status.atom, { n: "18", edge: "10.6 m", piece: "0.0516 nm" })));
  });

  it("previews the island with its bumps, no controls", async () => {
    renderWithProviders(<KochislandPreview paused />);
    expect(await island()).toBeInTheDocument();
    expect(corners("shore")).toBe(3 * 1025);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
