/**
 * The page of the stairs on chocolate against the engine's defaults (`src/test/experiments.ts`): the climb and the trick's charts, every
 * equation explained; the climber who goes up and stops at the top; twice the pace, another goal, a heavier climber; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StairclimbPage, StairclimbPreview } from "./stairclimb-page";

const X = E.stairclimb;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the climb: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_climb });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Frames by hand: each lets a twentieth of a second pass. */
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

describe("the stairs on chocolate", () => {
  it("draws the climb and the two charts, every equation explained, the bar whole at first", async () => {
    renderWithProviders(<StairclimbPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_pace })).toBeInTheDocument();
    // Two in the model, one in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(9);
    await says(S.ready, { height: "276" });
    expect(sliderText(X.play.efficiency)).toMatch(/^25\b/);
  });

  it("climbs and stops at the top", async () => {
    renderWithProviders(<StairclimbPage />);
    await scene();
    // Restart also starts, from the foot, whatever the kit calls Run just then.
    act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
    passSeconds(2);
    await says(S.going);
    // However many frames the run loses at its start, after ten seconds it has ended.
    passSeconds(10);
    await says(S.done, { height: "276", grams: "40", food: "893", work: "189" });
  }, 180_000);

  it("takes hardly less chocolate at twice the pace, and more for a heavier climber", async () => {
    renderWithProviders(<StairclimbPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    // The page's own setting, already climbed.
    act(() => fireEvent.click(buttons[3]));
    await says(S.done, { height: "276", grams: "40", food: "893", work: "189" });
    setSlider(X.play.pace_min, "120");
    await says(S.done, { height: "276", grams: "37", food: "825", work: "189" });
    setSlider(X.play.pace_min, "60");
    setSlider(X.play.person_kg, "105");
    await says(S.done, { height: "276", grams: "60", food: "1,340", work: "284" });
  });

  it("climbs one storey on a tenth of a square, and as high as Everest on thirteen bars", async () => {
    renderWithProviders(<StairclimbPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[3]));
    pick(X.goals.storey);
    await says(S.done, { height: "3", grams: "0.4", food: "9.7", work: "2.1" });
    expect(screen.getByText(plain(X.scene.bar))).toBeInTheDocument();
    pick(X.goals.everest);
    await says(S.done, { height: "8,849", grams: "1,278", food: "28,635", work: "6,075" });
    expect(screen.getByText(fill(X.scene.bar_of, { bar: "13", bars: "13" }))).toBeInTheDocument();
  });

  it("sets up the measured staircase", async () => {
    renderWithProviders(<StairclimbPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[0]));
    await says(S.done, { height: "27", grams: "3.2", food: "73", work: "16" });
    expect(sliderText(X.play.pace_min)).toMatch(/^95\b/);
  });

  it("previews the climb, no controls", async () => {
    renderWithProviders(<StairclimbPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
