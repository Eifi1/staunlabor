/**
 * The echo sounder, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * scene and the trick, every equation explained; a call from over the plain; a call from over the trough's middle, heard
 * too shallow; the way across; a slope with its own slider; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a call's echo is back at once; the frames are the test's own, so the
 * way across takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EchosounderPage, EchosounderPreview } from "./echosounder-page";

const M = E.echosounder;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const n = (value: number) => formatNumber(value, 0, "en");
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) => {
  const spoken = screen.getAllByRole("status").map((element) => element.textContent);
  expect(spoken).toContain(text);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the ship run to its end; the loop counts from the browser's clock and takes at most so much a frame. */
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

describe("the echo sounder", () => {
  it("draws the sea and the trick, every equation explained, and hears the plain where it is", async () => {
    renderWithProviders(<EchosounderPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(M.play.status.ready);
    press(M.play.call);
    await waitFor(() => says(fill(M.play.status.right, { t: "4.95", e: n(3700) })));
  });

  it("hears the walls of the trough before its bottom", async () => {
    renderWithProviders(<EchosounderPage />);
    await scene();
    setSlider(M.play.place, "0");
    press(M.play.call);
    await waitFor(() => says(fill(M.play.status.short, { t: "5.38", e: n(4027), h: n(4810) })));
  });

  it("sails across, call by call, and finds the trough too shallow", async () => {
    renderWithProviders(<EchosounderPage />);
    await scene();
    press(M.play.sail);
    runOut();
    await waitFor(() => says(fill(M.play.status.across, { of: "41", h: n(4810), e: n(4027) })));
  });

  it("gives the slope a slider of its own, and sets up a case", async () => {
    renderWithProviders(<EchosounderPage />);
    await scene();
    expect(screen.queryByRole("slider", { name: M.play.tilt })).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.grounds.slope })));
    expect(await screen.findByRole("slider", { name: M.play.tilt })).toBeInTheDocument();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => says(fill(M.play.status.short, { t: "4.50", e: n(3353), h: n(3700) })));
  });

  it("previews the ship across, no controls", async () => {
    renderWithProviders(<EchosounderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
