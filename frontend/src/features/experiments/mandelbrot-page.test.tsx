/**
 * The Mandelbrot set, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the start, every
 * equation explained; every line of the status with a place that gives it; the rounds one by one and in a run; the places worth a
 * look; magnifying and back; the end of the numbers; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own. jsdom draws no canvas, so the pictures themselves are held in `simulate.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MandelbrotPage, MandelbrotPreview } from "./mandelbrot-page";

const G = E.mandelbrot;
const P = G.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const map = () => screen.findByRole("img", { name: G.view_map });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** How many places the way of `z` has, the start among them. */
const places = () => (screen.getByTestId("way").getAttribute("d") ?? "").split("L").length;
const long = formatNumber(100_000, 0, "en");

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

describe("the Mandelbrot set", () => {
  it("shows the rabbit's place on the whole map, its way, and every equation explained", async () => {
    renderWithProviders(<MandelbrotPage />);
    await map();
    expect(screen.getByTestId("place")).toBeInTheDocument();
    expect(places()).toBe(41);
    expect(screen.getAllByTestId("beside")).toHaveLength(3);
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    says(fill(P.status.still_many, { rounds: long, places: "3" }));
  });

  it("says of every place what it does", async () => {
    renderWithProviders(<MandelbrotPage />);
    await map();
    const place = (re: string, im: string) => {
      setSlider(P.re, re);
      setSlider(P.im, im);
    };
    place("1", "0");
    says(fill(P.status.flies, { rounds: "3" }));
    expect(places()).toBe(4);
    expect(screen.getByText(P.caption_dust)).toBeInTheDocument();
    place("0", "0");
    says(fill(P.status.sure_one));
    place("-1", "0");
    says(fill(P.status.sure_many, { places: "2" }));
    place("0.25", "0.5");
    says(fill(P.status.sure));
    place("-2", "0");
    says(fill(P.status.still_one, { rounds: long }));
    place("-1.9", "0");
    says(fill(P.status.open, { rounds: long }));
    expect(screen.getByText(P.caption_whole)).toBeInTheDocument();
  });

  it("goes round by round, at a press and by itself, and starts over", async () => {
    renderWithProviders(<MandelbrotPage />);
    await map();
    setSlider(P.shown, "0");
    expect(places()).toBe(1);
    press(P.one);
    press(P.one);
    expect(places()).toBe(3);
    press(PLAY.run);
    run(20);
    const later = places();
    expect(later).toBeGreaterThan(4);
    press(PLAY.restart);
    expect(places()).toBeLessThan(later);
  });

  it("magnifies about the place and finds back to the whole set", async () => {
    renderWithProviders(<MandelbrotPage />);
    await map();
    const spot = () => screen.getByTestId("place").querySelector("circle");
    const before = Number(spot()?.getAttribute("cx"));
    setSlider(P.zeros, "3");
    expect(Number(spot()?.getAttribute("cx"))).toBeCloseTo(before, 3);
    setSlider(P.zeros, "0");
    expect(Number(spot()?.getAttribute("cx"))).toBeCloseTo(before, 3);
    press(P.look.spiral);
    expect(sliderText(P.zeros)).toContain("4");
    expect(screen.queryByText(P.blocks)).not.toBeInTheDocument();
  });

  it("says where the computer's numbers give out", async () => {
    renderWithProviders(<MandelbrotPage />);
    await map();
    press(P.look.end);
    expect(screen.getByText(P.blocks)).toBeInTheDocument();
    expect(screen.getByText(P.grain_tile)).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: P.re })).toBeDisabled();
    press(P.look.whole);
    expect(screen.queryByText(P.blocks)).not.toBeInTheDocument();
    expect(screen.getByRole("slider", { name: P.re })).toBeEnabled();
  });

  it("sets up a case", async () => {
    renderWithProviders(<MandelbrotPage />);
    await map();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => says(fill(P.status.flies, { rounds: "312" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => says(fill(P.status.flies, { rounds: formatNumber(31_417, 0, "en") })));
  });

  it("previews the map alone, no controls and no ring", async () => {
    renderWithProviders(<MandelbrotPreview paused />);
    expect(await map()).toBeInTheDocument();
    expect(screen.queryByTestId("place")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
