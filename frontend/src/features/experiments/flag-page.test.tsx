/**
 * The page of the flag in the wind against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * views, every equation explained; the wind below and above the threshold; the longer and the heavier flag that flap sooner; cotton
 * and its own weight; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlagPage, FlagPreview } from "./flag-page";
import { useTried } from "./tried";

const G = E.flag;
const { status: STATUS } = G.play;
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

describe("the flag in the wind", () => {
  it("draws the flag, its threshold and the pushes, every equation explained", async () => {
    renderWithProviders(<FlagPage />);
    await scene();
    for (const name of [G.view_threshold, G.view_push]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(STATUS.grows);
  });

  it("lies still below its threshold and in still air", async () => {
    renderWithProviders(<FlagPage />);
    await scene();
    setSlider(G.play.wind, "3.8");
    await says(STATUS.still);
    setSlider(G.play.wind, "3.9");
    await says(STATUS.grows);
    setSlider(G.play.wind, "0");
    await says(STATUS.calm);
    expect(screen.queryByTestId("wind")).not.toBeInTheDocument();
  });

  it("flaps sooner when it is longer, and when it is heavier", async () => {
    renderWithProviders(<FlagPage />);
    await scene();
    setSlider(G.play.wind, "3.6");
    await says(STATUS.still);
    setSlider(G.play.mass, "160");
    await says(STATUS.grows);
    setSlider(G.play.mass, "80");
    await says(STATUS.still);
    setSlider(G.play.length, "20");
    await says(STATUS.grows);
  });

  it("gives cotton its own mass and says that a real cloth hangs", async () => {
    renderWithProviders(<FlagPage />);
    await scene();
    expect(screen.queryByText(G.play.cloth)).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: G.play.cotton })));
    expect(await screen.findByText(G.play.cloth)).toBeInTheDocument();
    expect(sliderText(G.play.mass)).toMatch(/^138/);
  });

  it("sets up the film at its threshold and the paper below its own", async () => {
    renderWithProviders(<FlagPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(G.play.length)).toMatch(/^22/));
    expect(sliderText(G.play.mass)).toMatch(/^140/);
    act(() => fireEvent.click(buttons[4]));
    await says(STATUS.still);
    expect(sliderText(G.play.length)).toMatch(/^16/);
  });

  it("moves the flag where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<FlagPage />);
    await scene();
    const flag = () => screen.getByTestId("flag").getAttribute("points");
    const first = flag();
    await waitFor(() => expect(flag()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the flapping flag, no controls", async () => {
    renderWithProviders(<FlagPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
