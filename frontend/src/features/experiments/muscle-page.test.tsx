/**
 * The muscle's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; a heavy, a light and a too heavy weight; the two buttons that go to
 * the top; the check cases' "Set it up"; the lift, which moves the weight; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MusclePage, MusclePreview } from "./muscle-page";
import { useTried } from "./tried";

const M = E.muscle;
const STATUS = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: M.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the muscle", () => {
  it("draws the lift, the curves and the gears, every equation explained, 50 g too heavy for the top", async () => {
    renderWithProviders(<MusclePage />);
    await scene();
    for (const name of [M.view_curves, M.view_gears]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(STATUS.heavy, { time: "1.7", share: "54" }));
  });

  it("lifts 5 g in a flash with little power, and cannot move 150 g without a gear", async () => {
    renderWithProviders(<MusclePage />);
    await scene();
    setSlider(M.play.weight, "5");
    await says(fill(STATUS.light, { time: "0.16", share: "57" }));
    // The best gear for 5 g is beyond the slider's end.
    expect(screen.getByRole("button", { name: M.play.take_gear })).toBeDisabled();
    setSlider(M.play.weight, "150");
    await says(fill(STATUS.stuck, { pull: "150.0", hold: "70.7" }));
    press(M.play.take_gear);
    await says(fill(STATUS.best, { time: "0.38", share: "100" }));
    expect(sliderText(M.play.gear)).toMatch(/^0\.14/);
  });

  it("goes to the best weight, 20.6 g", async () => {
    renderWithProviders(<MusclePage />);
    await scene();
    press(M.play.take_weight);
    await says(fill(STATUS.best, { time: "0.38", share: "100" }));
    expect(sliderText(M.play.weight)).toMatch(/^20\.6/);
  });

  it("sets up its check cases, the usual curvature and the geared 150 g", async () => {
    renderWithProviders(<MusclePage />);
    await scene();
    const buttons = () => screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons()).toHaveLength(6);
    act(() => fireEvent.click(buttons()[0]));
    await waitFor(() => expect(sliderText(M.play.ratio)).toMatch(/^0\.25/));
    expect(sliderText(M.play.weight)).toMatch(/^21\.8/);
    act(() => fireEvent.click(buttons()[5]));
    await waitFor(() => expect(sliderText(M.play.weight)).toMatch(/^150/));
    expect(sliderText(M.play.ratio)).toMatch(/^0\.20/);
  });

  it("moves the weight up once it lifts", async () => {
    renderWithProviders(<MusclePage />);
    await scene();
    const floor = Number(screen.getByTestId("weight").getAttribute("y"));
    press(M.play.lift);
    await waitFor(() => expect(Number(screen.getByTestId("weight").getAttribute("y"))).toBeLessThan(floor), {
      timeout: 60_000,
    });
  }, 180_000);

  it("previews the lifts without a button", async () => {
    renderWithProviders(<MusclePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
