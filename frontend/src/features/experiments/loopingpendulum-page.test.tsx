/**
 * The mug catches itself, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the pencil, the
 * two charts, every equation explained; every way the run ends with a setting that gives it; the three starts' buttons; a check case by
 * "Set it up"; the run in slow motion; the preview.
 *
 * The letting go is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LoopingpendulumPage, LoopingpendulumPreview } from "./loopingpendulum-page";

const X = E.loopingpendulum;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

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

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the mug catches itself", () => {
  it("draws the pencil, the mug's height and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<LoopingpendulumPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_height })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.ready, { above: "54" });
  });

  it("lets go, and the mug hangs above the floor; a heavier one nearer to it", async () => {
    renderWithProviders(<LoopingpendulumPage />);
    await scene();
    press(P.release);
    says(P.status.held, { above: "7.0", turns: "5.7" });
    setSlider(P.mug_g, 600);
    says(P.status.ready, { above: "54" });
    press(P.release);
    says(P.status.held, { above: "4.1", turns: "4.4" });
  });

  it("drops the mug if the nut only hangs, and does not hold it without friction", async () => {
    renderWithProviders(<LoopingpendulumPage />);
    await scene();
    press(P.starts.straight);
    press(P.release);
    says(P.status.floor, { time: "0.37" });
    expect(screen.getByText(P.at_end)).toBeInTheDocument();
    press(P.starts.slippery);
    press(P.release);
    says(P.status.pencil, { time: "2.01" });
    press(P.starts.side);
    says(P.status.ready, { above: "54" });
    expect(screen.getByText(P.at_stop)).toBeInTheDocument();
  });

  it("sets up the measured experiment", async () => {
    renderWithProviders(<LoopingpendulumPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.mug_g)).toMatch(/^100\b/);
    expect(sliderText(P.string_m)).toMatch(/^58\.5\b/);
    press(P.release);
    says(P.status.held, { above: "15", turns: "5.3" });
  });

  it("begins with the nut still held when it moves", async () => {
    motion(false);
    renderWithProviders(<LoopingpendulumPage />);
    await scene();
    press(P.release);
    says(P.status.ready, { above: "54" });
  });

  it("previews the pencil, no controls", async () => {
    renderWithProviders(<LoopingpendulumPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
