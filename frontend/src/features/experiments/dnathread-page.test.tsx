/**
 * Two metres in a cell, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * nucleus, the ruler and the trick, every equation explained; the human's thread fits, the fern's in its own nucleus;
 * a nucleus too narrow says so in the drawing, one just wide enough holds it only packed; the football's sizes; the whole thread pulled out; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so eight seconds of pulling take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DnathreadPage, DnathreadPreview } from "./dnathread-page";

const M = E.dnathread;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The line under the sliders: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((e) => plain(e.textContent))).toContain(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const HUMAN = { length: "2.07 m", share: "5.7" };
const OUT = { length: "2.07 m", discs: "2.3" };

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the thread run out; the loop counts from the browser's clock and takes at most so much a frame. */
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

describe("two metres in a cell", () => {
  it("draws the nucleus, the ruler and the trick, every equation explained, a human's thread fitting in", async () => {
    renderWithProviders(<DnathreadPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_ruler })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(M.play.status.fits, HUMAN);
  });

  it("gives the fern its own nucleus, and says in the drawing when a human's is too small for its thread", async () => {
    renderWithProviders(<DnathreadPage />);
    const drawing = await scene();
    press(M.play.fern);
    await says(M.play.status.fits, { length: "105 m", share: "5.2" });
    expect(plain(drawing.textContent)).toContain(fill(M.scene.nucleus, { size: "23.0 µm" }));
    expect(drawing).not.toHaveTextContent(M.scene.bursts);
    const field = screen.getByRole("textbox", { name: `${M.play.nucleus} (µm)` });
    fireEvent.change(field, { target: { value: "6" } });
    fireEvent.blur(field);
    await says(M.play.status.bursts, { length: "105 m", width: "8.9" });
    expect(drawing).toHaveTextContent(M.scene.bursts);
    press(M.play.human);
    await says(M.play.status.fits, HUMAN);
    expect(drawing).not.toHaveTextContent(M.scene.bursts);
  });

  it("asks for tight packing in a narrow nucleus", async () => {
    renderWithProviders(<DnathreadPage />);
    await scene();
    const field = screen.getByRole("textbox", { name: `${M.play.nucleus} (µm)` });
    fireEvent.change(field, { target: { value: "2.6" } });
    fireEvent.blur(field);
    await says(M.play.status.tight, { length: "2.07 m", share: "71" });
  });

  it("names the football's sizes", async () => {
    renderWithProviders(<DnathreadPage />);
    const drawing = await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.football })));
    expect(plain(drawing.textContent)).toContain(fill(M.scene.whole, { length: "76 km" }));
    expect(plain(drawing.textContent)).toContain(fill(M.scene.thick, { thick: "0.073 mm" }));
  });

  it("pulls the whole thread out", async () => {
    renderWithProviders(<DnathreadPage />);
    await scene();
    press("Start");
    runOut();
    await says(M.play.status.out, OUT);
  }, 60_000);

  it("sets up a case with the thread pulled out", async () => {
    renderWithProviders(<DnathreadPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(M.play.status.out, OUT);
  });

  it("previews the thread being pulled out, no controls", async () => {
    renderWithProviders(<DnathreadPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
