/**
 * The page of the hoop that does not fall against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained; a beat too slow and the
 * hoop on the floor, launched again; a launch the beat does not catch; the straight figure and the
 * cone; the check cases' "Set it up"; the run, which turns the hoop; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom every change
 * is shown half a minute later.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HulahoopPage, HulahoopPreview } from "./hulahoop-page";
import { useTried } from "./tried";

const H = E.hulahoop;
const STATUS = H.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: H.view_scene });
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

describe("the hoop that does not fall", () => {
  it("draws the hoop, its two charts and what people chose, every equation explained", async () => {
    renderWithProviders(<HulahoopPage />);
    await scene();
    for (const name of [H.view_lift, H.view_rate, H.view_people]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(STATUS.holds, { depth: "11.7" }));
  });

  it("hangs higher at a quicker beat, and falls at one too slow", async () => {
    renderWithProviders(<HulahoopPage />);
    await scene();
    setSlider(H.play.beat, "1.6");
    await says(fill(STATUS.down_beat, { beat: "1.60", least: "1.72" }));
    // A hoop that has fallen is launched again by the next change.
    setSlider(H.play.beat, "2.5");
    await says(fill(STATUS.holds, { depth: "6.7" }));
    setSlider(H.play.hoop, "60");
    await says(fill(STATUS.holds, { depth: "10.9" }));
  });

  it("does not catch a launch that is too slow, unless the hips swing wider", async () => {
    renderWithProviders(<HulahoopPage />);
    await scene();
    setSlider(H.play.launch, "40");
    await says(STATUS.down_late);
    setSlider(H.play.launch, "0");
    await says(STATUS.off);
    setSlider(H.play.swing, "8");
    setSlider(H.play.launch, "40");
    await says(STATUS.swings);
  });

  it("holds on no other figure", async () => {
    renderWithProviders(<HulahoopPage />);
    await scene();
    pick(H.play.body_straight);
    await says(STATUS.down_straight);
    expect(screen.getByText(H.play.nowhere)).toBeInTheDocument();
    pick(H.play.body_cone);
    await says(STATUS.up);
    expect(screen.getByText(H.play.tipping_note)).toBeInTheDocument();
    setSlider(H.play.beat, "1.8");
    await says(STATUS.down_cone);
    pick(H.play.body_hourglass);
    await says(fill(STATUS.holds, { depth: "17.1" }));
  });

  it("sets up its check cases, the cone and the swing", async () => {
    renderWithProviders(<HulahoopPage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[3]));
    await says(STATUS.up);
    act(() => fireEvent.click(buttons()[4]));
    await waitFor(() => expect(sliderText(H.play.launch)).toMatch(/^80/));
    await says(STATUS.swings);
  });

  it("turns the hoop once it is launched", async () => {
    renderWithProviders(<HulahoopPage />);
    const before = (await scene()).innerHTML;
    act(() => fireEvent.click(screen.getByRole("button", { name: H.play.throw })));
    await waitFor(async () => expect((await scene()).innerHTML).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the hoop without a button", async () => {
    renderWithProviders(<HulahoopPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
