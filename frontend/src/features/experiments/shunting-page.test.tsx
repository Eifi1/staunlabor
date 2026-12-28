/**
 * The wagon on the hump, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the yard, the
 * charts, every equation explained; a wagon let go too fast, just right and too slowly; an empty one; a check case by "Set it up"; the
 * run in motion; the preview.
 *
 * The run is mostly read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited
 * for. The one that moves gets its frames one by one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ShuntingPage, ShuntingPreview } from "./shunting-page";

const X = E.shunting;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_yard });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's line among the status regions: the kit's tiles have some of their own. */
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  expect(lines()).toContain(plain(fill(line, values)));
const LIMITS = { target: "1.50", sure: "120" };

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

describe("the wagon on the hump", () => {
  it("draws the yard, the run, the trick and the energy, every equation explained, and stands on the top", async () => {
    renderWithProviders(<ShuntingPage />);
    await scene();
    for (const name of [X.view_run, X.view_hit, X.view_energy]) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready);
  });

  it("hits too hard as it starts, and touches gently once braked right", async () => {
    renderWithProviders(<ShuntingPage />);
    await scene();
    press(P.roll);
    says(P.status.over, { ...LIMITS, touch: "3.18", kj: "202" });
    press(P.brake_right);
    says(P.status.ready);
    expect(sliderText(P.release_m_s)).toMatch(/^2\.85\b/);
    press(P.roll);
    says(P.status.soft, { touch: "1.50", together: "0.75", kj: "45" });
    // A wagon that rolls less easily no longer gets there.
    setSlider(P.resistance_permille, 2);
    press(P.roll);
    says(P.status.short, { gap: "92.7" });
  });

  it("asks less of the buffers when the rolling wagon is empty", async () => {
    renderWithProviders(<ShuntingPage />);
    await scene();
    press(P.empty);
    expect(sliderText(P.wagon_t)).toMatch(/^22\b/);
    press(P.roll);
    says(P.status.hard, { ...LIMITS, touch: "3.18", kj: "87" });
    press(P.full);
    expect(sliderText(P.wagon_t)).toMatch(/^80\b/);
    says(P.status.ready);
  });

  it("sets up a check case", async () => {
    renderWithProviders(<ShuntingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    press(P.roll);
    says(P.status.over, { ...LIMITS, touch: "3.33", kj: "222" });
  });

  it("rolls down the hump, through the brake and on, in time lapse", async () => {
    motion(false);
    const pass = frames();
    renderWithProviders(<ShuntingPage />);
    await scene();
    press(P.roll);
    const begins = (line: string) => plain(line).split("{{speed}}")[0];
    const seen = (line: string) => lines().some((text) => text.startsWith(begins(line)));
    // Half a second of the yard's a frame, at ten times its pace: some 28 s to the brake's end.
    for (const line of [P.status.slope, P.status.level, P.status.brake, P.status.track]) {
      for (let k = 0; k < 60 && !seen(line); k += 1) pass();
      expect(seen(line)).toBe(true);
    }
  }, 60_000);

  it("previews the yard, no controls", async () => {
    renderWithProviders(<ShuntingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
