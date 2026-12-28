/**
 * The page of the egg without a shell against the engine's defaults (`src/test/experiments.ts`): the glass, the chart and the split bar, every
 * equation explained; the run to its end; the hours set by hand; the glass with too little vinegar and the one with fresh vinegar; the check
 * cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { VinegareggPage, VinegareggPreview } from "./vinegaregg-page";

const X = E.vinegaregg;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const egg = () => screen.findByRole("img", { name: X.view_egg });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const restart = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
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

describe("the egg without a shell", () => {
  it("draws the glass, the chart and the bar, every equation explained, and waits with a whole shell", async () => {
    renderWithProviders(<VinegareggPage />);
    expect(await egg()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_split })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.start);
  });

  it("runs until the shell is gone and the five days are over", async () => {
    renderWithProviders(<VinegareggPage />);
    await egg();
    restart();
    // However many frames the run loses at its start, after eighteen seconds it has ended.
    passSeconds(18);
    await says(S.gone, { done: "70.5", gas: "1.37", salt: "9.0" });
    expect(sliderText(X.play.hours)).toMatch(/^120/);
  }, 180_000);

  it("has about half the shell left after a day", async () => {
    renderWithProviders(<VinegareggPage />);
    await egg();
    setSlider(X.play.hours, "24");
    await says(S.works, { hours: "24", left: "53", gas: "0.65" });
  });

  it("stops short with too little vinegar, unless it is changed", async () => {
    renderWithProviders(<VinegareggPage />);
    await egg();
    setSlider(X.play.vinegar, "100");
    await says(S.start_short);
    setSlider(X.play.hours, "24");
    await says(S.short, { hours: "24", left: "60", stays: "27" });
    pick(X.play.changes.day);
    setSlider(X.play.hours, "80");
    await says(S.gone, { done: "77.2", gas: "1.37", salt: "9.0" });
  });

  it("says when the acid is used up", async () => {
    renderWithProviders(<VinegareggPage />);
    await egg();
    setSlider(X.play.vinegar, "100");
    setSlider(X.play.hours, "120");
    await says(S.spent, { left: "28" });
  });

  it("sets up the glass with fresh vinegar", async () => {
    renderWithProviders(<VinegareggPage />);
    await egg();
    await setUp(5);
    await says(S.gone, { done: "51.3", gas: "1.37", salt: "9.0" });
    expect(sliderText(X.play.hours)).toMatch(/^60/);
  });

  it("previews the egg, no controls", async () => {
    renderWithProviders(<VinegareggPreview paused />);
    expect(await egg()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
