/**
 * The load hangs still, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the crane, the
 * three charts, every equation explained; one, two and three pushes in and out of time; the second push given by hand; a check case by
 * "Set it up"; the preview.
 *
 * The setting off is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be
 * waited for. The run by hand has to move; its frames are given one by one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CraneloadPage, CraneloadPreview } from "./craneload-page";

const X = E.craneload;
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

describe("the load hangs still", () => {
  it("draws the crane, the swing, the trick and the wait, every equation explained, and stands still", async () => {
    renderWithProviders(<CraneloadPage />);
    await scene();
    for (const name of [X.view_swing, X.view_parts]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Folded away with the background, so without a role until it is opened.
    expect(screen.getByLabelText(X.view_wait)).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("leaves the load swinging after a wrong wait and hanging still after half a swing", async () => {
    renderWithProviders(<CraneloadPage />);
    await scene();
    press(P.drive);
    says(P.status.swings, { cm: "88", one: "112" });
    press(P.ways.half);
    says(P.status.ready);
    expect(sliderText(P.wait_s)).toMatch(/^2\.35\b/);
    press(P.drive);
    says(P.status.still);
    // Another rope: the wait no longer fits.
    setSlider(P.rope_m, 3);
    press(P.drive);
    says(P.status.swings, { cm: "44", one: "83" });
  });

  it("swings fully after one push, whose wait counts for nothing, and hangs still after three", async () => {
    renderWithProviders(<CraneloadPage />);
    await scene();
    press(P.ways.one);
    expect(screen.getByRole("slider", { name: P.wait_s })).toBeDisabled();
    press(P.drive);
    says(P.status.one, { cm: "112" });
    press(P.ways.three);
    expect(screen.getByRole("slider", { name: P.wait_s })).toBeEnabled();
    press(P.drive);
    says(P.status.still);
  });

  it("gives the second push at the reader's word", async () => {
    motion(false);
    const pass = frames();
    renderWithProviders(<CraneloadPage />);
    await scene();
    expect(screen.getByRole("button", { name: P.push_now })).toBeDisabled();
    press(P.by_hand);
    const ahead = plain(P.status.ahead).split("{{cm}}")[1];
    // Until the load has passed under the trolley and comes out ahead of it.
    for (let k = 0; k < 200 && !lines().some((line) => line.endsWith(ahead)); k += 1) pass();
    press(P.push_now);
    expect(sliderText(P.wait_s)).toMatch(/^2\.[34]/);
    expect(screen.getByRole("button", { name: P.push_now })).toBeDisabled();
  }, 60_000);

  it("sets up a check case", async () => {
    renderWithProviders(<CraneloadPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(P.pushes)).toMatch(/^3\b/);
    press(P.drive);
    says(P.status.still);
  });

  it("previews the crane, no controls", async () => {
    renderWithProviders(<CraneloadPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
