/**
 * Steel on steel rolls on, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): both lanes, the
 * two charts, every equation explained; let go on their own wheels and on swapped ones; a check case by "Set it up"; the clock on the way;
 * the preview.
 *
 * Letting go is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited
 * for. The one run that has to move gets its frames by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RollingtyrePage, RollingtyrePreview } from "./rollingtyre-page";

const X = E.rollingtyre;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's line among the status regions: the kit's tiles have some of their own. */
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  expect(lines()).toContain(plain(fill(line, values)));

function motion(reduced: boolean) {
  // jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion.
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
}

/** The browser's frames, given by hand: each call lets a twentieth of a second pass. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = performance.now() + 60_000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return () =>
    act(() => {
      const callback = next;
      next = null;
      now += 50;
      callback?.(now);
    });
}

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("steel on steel rolls on", () => {
  it("draws the lanes, the speeds and the four ways, every equation explained, both not yet let go", async () => {
    renderWithProviders(<RollingtyrePage />);
    await scene();
    for (const name of [X.view_chart, X.view_ways]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { speed: "50" });
  });

  it("has the car stand after 819 m and the train after ten kilometres, until something changes", async () => {
    renderWithProviders(<RollingtyrePage />);
    await scene();
    press(P.let_go);
    says(P.status.done, { car: "819 m", car_min: "2.1", train: "10.50 km", train_min: "28.2" });
    setSlider(P.speed_km_h, 100);
    says(P.status.ready, { speed: "100" });
  });

  it("sets up a slow roll by a check case", async () => {
    renderWithProviders(<RollingtyrePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.speed_km_h)).toMatch(/^10\b/);
    press(P.let_go);
    says(P.status.done, { car: "39 m", car_min: "0.5", train: "578 m", train_min: "7.0" });
  });

  it("tells the car from the train on the way: both rolling, then the train alone", async () => {
    motion(false);
    const pass = frames();
    renderWithProviders(<RollingtyrePage />);
    await scene();
    press(P.let_go);
    const start = (line: string) => plain(line).split("{{")[0];
    // The whole sentence's words between its first two values: they differ from line to line.
    const middle = (line: string) => plain(line).split("}}")[1].split("{{")[0];
    const seen = (line: string) =>
      lines().some((text) => text.startsWith(start(line)) && text.includes(middle(line).trim()));
    for (let k = 0; k < 20 && !seen(P.status.both); k += 1) pass();
    expect(seen(P.status.both)).toBe(true);
    for (let k = 0; k < 120 && !seen(P.status.car_stands); k += 1) pass();
    expect(seen(P.status.car_stands)).toBe(true);
  }, 60_000);

  it("previews the two, no controls", async () => {
    renderWithProviders(<RollingtyrePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
