/**
 * The rolling ship's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the four drawings, every equation explained; the start, where a small
 * roll grows; faster and in calm water, where it fades; the nudge; the check cases' "Set it up"; and
 * the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RollingPage, RollingPreview } from "./rolling-page";
import { useTried } from "./tried";

const R = E.rolling;
const S = R.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (...lines: string[]) => waitFor(() => expect(status()).toContain(lines.join(" ")));
const scene = () => screen.findByRole("img", { name: R.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the ship that waves from ahead make roll", () => {
  it("draws the ship, its track, the map and one roll, every equation explained; a small roll grows at the start", async () => {
    renderWithProviders(<RollingPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [R.view_trace, R.view_map, R.view_beat]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.grows, { n: "1.66" }), fill(S.largest, { deg: "2" }));
    expect(screen.getByText(fill(R.scene.wave, { s: "12.9" }))).toBeInTheDocument();
  });

  it("lets a small roll fade at 16 knots, and at 20 knots no wave of the page makes it grow", async () => {
    renderWithProviders(<RollingPage />);
    await scene();
    setSlider(R.play.speed, "16");
    await says(fill(S.fades, { percent: "85" }), fill(S.largest, { deg: "2" }));
    expect(screen.queryByText(R.play.needed_none)).not.toBeInTheDocument();
    setSlider(R.play.speed, "20");
    expect(await screen.findByText(R.play.needed_none)).toBeInTheDocument();
  });

  it("heels the ship by two degrees more when nudged", async () => {
    renderWithProviders(<RollingPage />);
    await scene();
    press(R.play.nudge);
    await says(fill(S.grows, { n: "1.66" }), fill(S.largest, { deg: "4" }));
  });

  it("sets up a check case, the ship's speed and damping", async () => {
    renderWithProviders(<RollingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(R.play.speed)).toMatch(/^16\.0/));
    expect(sliderText(R.play.damping)).toMatch(/^0\.0/);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(R.play.heading)).toMatch(/^60/));
  });

  it("previews the ship heeled, no controls", async () => {
    renderWithProviders(<RollingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(R.scene.heel, { deg: "20" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
