/**
 * The page of the chemical garden against the engine's defaults (`src/test/experiments.ts`): the glass, the sketches and the chart, every equation
 * explained; the stalk that grows to the surface; the drops and the liquid too thin; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChemgardenPage, ChemgardenPreview } from "./chemgarden-page";

const X = E.chemgarden;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
/** Whether a line has the sentence's words, whatever its numbers. */
const shows = (sentence: string) => {
  const pieces = plain(sentence).split(/\{\{\w+\}\}/);
  return lines().some((line) => pieces.every((piece) => line.includes(piece)));
};
const says = (sentence: string) => waitFor(() => expect(shows(sentence)).toBe(true));
const garden = () => screen.findByRole("img", { name: X.view_garden });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second. */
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

describe("the chemical garden", () => {
  it("draws the glass, the sketches and the chart, every equation explained", async () => {
    renderWithProviders(<ChemgardenPage />);
    expect(await garden()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_steps })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(shows(S.jet)).toBe(true);
  });

  it("grows the stalk to the surface in eleven and a half minutes, sixty times faster", async () => {
    renderWithProviders(<ChemgardenPage />);
    await garden();
    press(PLAY.restart);
    passSeconds(5);
    expect(shows(S.jet)).toBe(true);
    passSeconds(8);
    expect(shows(S.top)).toBe(true);
    expect(lines().some((line) => line.includes("11.5"))).toBe(true);
  }, 180_000);

  it("lets go drops with more copper sulfate and grows nothing with too little", async () => {
    renderWithProviders(<ChemgardenPage />);
    await garden();
    press(X.play.liquids.drops);
    await says(S.drops);
    press(X.play.liquids.thin);
    await says(S.none);
    expect(screen.getAllByText(X.play.no_stalk)).toHaveLength(5);
    press(X.play.liquids.jet);
    await says(S.jet);
    expect(screen.getByText(X.play.no_drops)).toBeInTheDocument();
  });

  it("begins the drops at a tenth of a mole in a litre", async () => {
    renderWithProviders(<ChemgardenPage />);
    await garden();
    setSlider(X.play.copper, "0.09");
    await says(S.jet);
    setSlider(X.play.copper, "0.1");
    await says(S.drops);
  });

  it("sets up a check case's liquid, a new grain", async () => {
    renderWithProviders(<ChemgardenPage />);
    await garden();
    await setUp(2);
    expect(sliderText(X.play.flow)).toMatch(/^3/);
    await says(S.drops);
  });

  it("previews the garden, no controls", async () => {
    renderWithProviders(<ChemgardenPreview paused />);
    expect(await garden()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
