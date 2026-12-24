/**
 * The page of the balls that throttle the steam against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained; more load and less
 * speed; the eager governor that hunts; the engine without a governor; the check cases' "Set it
 * up"; the run, which turns the balls; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom every
 * change is shown half a minute later.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GovernorPage, GovernorPreview } from "./governor-page";
import { useTried } from "./tried";

const G = E.governor;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

function reduceMotion(reduced: boolean) {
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
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the balls that throttle the steam", () => {
  it("draws the engine, its last half minute, the funnel and the trick's two runs, every equation explained", async () => {
    renderWithProviders(<GovernorPage />);
    await scene();
    for (const name of [G.view_trace, G.view_funnel, G.view_runs]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(STATUS.calm, { load: "50", rpm: "50.0" }));
  });

  it("settles slower under more load, and hunts once it is set too eager", async () => {
    renderWithProviders(<GovernorPage />);
    await scene();
    click(G.play.more);
    await says(fill(STATUS.calm, { load: "70", rpm: "47.8" }));
    click(G.play.more);
    await says(fill(STATUS.calm, { load: "90", rpm: "45.9" }));
    expect(screen.getByRole("button", { name: G.play.more })).toBeDisabled();
    setSlider(G.play.load, "80");
    await says(fill(STATUS.calm, { load: "80", rpm: "46.8" }));
    setSlider(G.play.gain, "12");
    await says(fill(STATUS.hunts, { load: "80", rpm: "49.1" }));
    expect(screen.getByText(G.play.fade_never)).toBeInTheDocument();
  });

  it("runs away without the governor, and stands still under too much load", async () => {
    renderWithProviders(<GovernorPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: G.play.governor_off })));
    await says(STATUS.free_even);
    click(G.play.less);
    await says(fill(STATUS.free_up, { valve: "50", load: "30" }));
    setSlider(G.play.load, "70");
    await says(fill(STATUS.free_down, { valve: "50", load: "70" }));
  });

  it("sets up its check cases, the eager edge and the runaway", async () => {
    renderWithProviders(<GovernorPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[1]));
    await says(fill(STATUS.calm, { load: "80", rpm: "46.8" }));
    act(() => fireEvent.click(buttons()[3]));
    await waitFor(() => expect(sliderText(G.play.gain)).toMatch(/^5\.0/));
    act(() => fireEvent.click(buttons()[5]));
    await says(fill(STATUS.free_up, { valve: "80", load: "50" }));
  });

  it("turns the balls as it runs", async () => {
    reduceMotion(false);
    renderWithProviders(<GovernorPage />);
    const before = (await scene()).innerHTML;
    await waitFor(async () => expect((await scene()).innerHTML).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the engine without a button", async () => {
    renderWithProviders(<GovernorPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
