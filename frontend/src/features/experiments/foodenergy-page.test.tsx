/**
 * The page of the energy in food against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three drawings, every equation explained; the bar that lifts the car and
 * stops at the top; the stairs with their heat; another food and another car; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FoodenergyPage, FoodenergyPreview } from "./foodenergy-page";
import { useTried } from "./tried";

const F = E.foodenergy;
const P = F.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Frames by hand: each call lets `ms` pass in one frame. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a bar of chocolate lifts a car", () => {
  it("draws the lift, the calorimeter and the bars, every equation explained, the portion whole at first", async () => {
    renderWithProviders(<FoodenergyPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [F.view_bomb, F.view_gram]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.ready_lift, { energy: "2,238" }));
  });

  it("lifts the car and stops at the top", async () => {
    renderWithProviders(<FoodenergyPage />);
    await scene();
    // Restart also starts, from the ground, whatever the kit calls Run just then.
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    passSeconds(2);
    expect(status()).toContain(S.going_lift);
    // However many frames the run loses at its start, after ten seconds it has ended.
    passSeconds(10);
    await says(fill(S.done_lift, { height: "228", energy: "2,238" }));
  }, 180_000);

  it("sets up the check cases, the stairs with three parts of heat among them", async () => {
    renderWithProviders(<FoodenergyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(fill(S.done_climb, { height: "815", heat: "1,678", energy: "2,238" }));
    // Beside a way up this long stands the tower, with its height.
    expect(screen.getByText(fill(F.scene.eiffel, { height: "330" }))).toBeInTheDocument();
    expect(screen.getByText(P.tiles.with_rest)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[1]));
    await says(fill(S.done_lift, { height: "228", energy: "2,238" }));
    expect(screen.queryByText(P.tiles.with_rest)).not.toBeInTheDocument();
  });

  it("follows another food, another portion and another car", async () => {
    renderWithProviders(<FoodenergyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[1]));
    pick(F.foods.cucumber);
    await says(fill(S.done_lift, { height: "7.8", energy: "77" }));
    expect(screen.getByText(fill(F.scene.house, { height: "10" }))).toBeInTheDocument();
    pick(F.foods.chocolate);
    setSlider(P.car_kg, "2000");
    await says(fill(S.done_lift, { height: "114", energy: "2,238" }));
    setSlider(P.grams, "200");
    await says(fill(S.done_lift, { height: "228", energy: "4,476" }));
  });

  it("shows the person's own sliders on the stairs", async () => {
    renderWithProviders(<FoodenergyPage />);
    await scene();
    pick(P.ways.climb);
    await says(fill(S.ready_climb, { energy: "2,238" }));
    expect(sliderText(P.efficiency)).toMatch(/^25\b/);
    expect(screen.queryByRole("slider", { name: P.car_kg })).not.toBeInTheDocument();
  });

  it("previews the lift, no controls", async () => {
    renderWithProviders(<FoodenergyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
