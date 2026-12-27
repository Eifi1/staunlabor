/**
 * The storm with an eye, the page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the maps, the wind and the trick, every equation explained; the ring ready at 500 km;
 * let go, it comes to 27 km; on the equator into the middle; without friction to 70 km; a slider; a check case's "Set
 * it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the ring waits for the start; the frames are the test's own, so
 * eight seconds of film take none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HurricanePage, HurricanePreview } from "./hurricane-page";

const M = E.hurricane;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: where the ring is. */
const status = () =>
  screen.getAllByRole("status").find((element) => /ring/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
const ready = fill(M.play.status.ready, { r: "500", v: "9.4" });

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the film run to its end; the loop counts from the browser's clock and takes at most so much a frame. */
function runOut() {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < 1000 && frames.length > 0; i++) {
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

describe("the storm with an eye", () => {
  it("draws the ring, the wind and the trick, every equation explained, the ring ready far out", async () => {
    renderWithProviders(<HurricanePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(ready);
  });

  it("lets the ring in to 27 km and no nearer", async () => {
    renderWithProviders(<HurricanePage />);
    await scene();
    press("Start");
    runOut();
    const end = { h: "7.6", r: "27", v: "53", eye: "54" };
    await waitFor(() => expect(status()).toBe(fill(M.play.status.turned, end)));
  });

  it("runs it straight into the middle on the equator, and keeps it farther out without friction", async () => {
    renderWithProviders(<HurricanePage />);
    await scene();
    press(M.play.equator);
    await waitFor(() => expect(status()).toBe(fill(M.play.status.ready_equator, { r: "500" })));
    press("Start");
    runOut();
    await waitFor(() => expect(status()).toBe(fill(M.play.status.middle, { h: "7.2" })));
    press(M.play.as_first);
    await waitFor(() => expect(status()).toBe(ready));
    press(M.play.smooth);
    press("Start");
    runOut();
    const end = { h: "6.4", r: "70", v: "66", eye: "139" };
    await waitFor(() => expect(status()).toBe(fill(M.play.status.turned, end)));
  });

  it("answers a slider, and sets up a case", async () => {
    renderWithProviders(<HurricanePage />);
    await scene();
    setSlider(M.play.start, "300");
    await waitFor(() => expect(status()).toBe(fill(M.play.status.ready, { r: "300", v: "5.7" })));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toBe(fill(M.play.status.ready_equator, { r: "500" })));
  });

  it("previews the ring on its way in, no controls", async () => {
    renderWithProviders(<HurricanePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
