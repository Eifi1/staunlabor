/**
 * The milk drives on, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the lorry, the
 * two charts and the three tanks, every equation explained; the braking of a half-full and of a full tank; the chambers; a check case
 * by "Set it up"; the preview.
 *
 * The braking is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for;
 * one test lets some frames pass by hand and reads the lorry while it brakes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TankerPage, TankerPreview } from "./tanker-page";

const X = E.tanker;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const scene = () => screen.findByRole("img", { name: X.view_lorry });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's line among the status regions: the kit's tiles have some of their own. */
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** A line of the page's stands there, whatever its numbers. */
const says = (line: string) => {
  const words = plain(line)
    .split(/\{\{\w+\}\}/)
    .map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`^${words.join("\\d+")}$`);
  expect(lines().filter((shown) => pattern.test(shown))).toHaveLength(1);
};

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

describe("the milk drives on", () => {
  it("draws the lorry, the charts and the three tanks, every equation explained, and drives evenly", async () => {
    renderWithProviders(<TankerPage />);
    await scene();
    for (const name of [X.view_moved, X.view_push, X.view_three]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("goes on sloshing half full, and stands still brim-full", async () => {
    renderWithProviders(<TankerPage />);
    await scene();
    press(P.brake);
    says(P.status.stand_front);
    press(P.ways.full);
    says(P.status.ready);
    expect(sliderText(P.fill)).toMatch(/^100\b/);
    press(P.brake);
    says(P.status.stand_full);
  });

  it("starts afresh with every change, and names the walls in the chart once there are any", async () => {
    renderWithProviders(<TankerPage />);
    await scene();
    press(P.brake);
    expect(screen.queryByText(X.chart.open)).not.toBeInTheDocument();
    setSlider(P.chambers, 4);
    says(P.status.ready);
    expect(screen.getByText(X.chart.open)).toBeInTheDocument();
  });

  it("pushes the lorry forward while it brakes", async () => {
    motion(false);
    const pass = frames();
    renderWithProviders(<TankerPage />);
    await scene();
    press(P.brake);
    for (let k = 0; k < 12; k += 1) pass();
    says(P.status.brake_front);
  }, 60_000);

  it("sets up a check case", async () => {
    renderWithProviders(<TankerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.fill)).toMatch(/^30\b/);
    says(P.status.ready);
  });

  it("previews the lorry, no controls", async () => {
    renderWithProviders(<TankerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
