/**
 * The braking page against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; both cars
 * braked to a stand; thirty against fifty, still unbraked; locked wheels; the
 * check cases' "Set it up"; and the preview.
 *
 * But for the run itself the page is read for a reader who asked for reduced
 * motion, for whom the cars wait.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BrakesPage, BrakesPreview } from "./brakes-page";
import { useTried } from "./tried";

const P = E.brakes;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const setUp = async (which: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[which]));
};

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

describe("twice as fast, four times as far", () => {
  it("draws the cars, both charts and the squares, every equation explained, the cars waiting", async () => {
    renderWithProviders(<BrakesPage />);
    await scene();
    for (const name of [P.view_speed, P.view_grip, P.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(P.play.status.drive);
  });

  it("drives both to a stand, the faster still at fifty where the slower stands", { timeout: 180_000 }, async () => {
    reduceMotion(false);
    renderWithProviders(<BrakesPage />);
    await scene();
    const rest = fill(P.play.status.rest, { slow: "50", way: "37.6", rest: "50" });
    await waitFor(() => expect(status()).toContain(rest), { timeout: 60_000 });
    expect(screen.getByText(fill(P.play.here, { v: "50" }))).toBeInTheDocument();
    // Any change sends them back to the start.
    setSlider(P.play.slow, 100);
    await waitFor(() => expect(status()).toContain(P.play.status.drive));
  });

  it("sets up thirty against fifty, whose driver has not begun to brake", async () => {
    renderWithProviders(<BrakesPage />);
    await scene();
    await setUp(3);
    await waitFor(() => expect(sliderText(P.play.slow)).toMatch(/^30\b/));
    expect(sliderText(P.play.more)).toMatch(/^20\b/);
    expect(status()).toContain(fill(P.play.status.unbraked, { slow: "30", way: "20.2", rest: "50" }));
  });

  it("sets up ice without a reaction, and wheels locked in the wet", async () => {
    renderWithProviders(<BrakesPage />);
    await scene();
    await setUp(4);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.rest, { slow: "50", way: "98.4", rest: "33" })));
    await setUp(5);
    await waitFor(() => expect(status()).toContain(fill(P.play.status.rest, { slow: "50", way: "43.2", rest: "45" })));
    expect(screen.getByText(P.play.kinds.locked_note)).toBeInTheDocument();
    expect(screen.queryByText(P.play.kinds.abs_note)).not.toBeInTheDocument();
  });

  it("previews both cars, no controls", async () => {
    renderWithProviders(<BrakesPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
