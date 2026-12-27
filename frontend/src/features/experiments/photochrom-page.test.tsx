/**
 * The darkening glasses' page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the lens that darkens in the sun on faked frames; the places, the cold and the heat; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhotochromPage, PhotochromPreview } from "./photochrom-page";

const X = E.photochrom;
const S = X.play.status;
const NBSP = "\u00a0";
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const says = (words: string, light: string, end = "") => words.replace("{{light}}", light).replace("{{end}}", end);
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const glasses = () => screen.findByRole("img", { name: X.view_glasses });
const dark = () => Number(screen.getByTestId("lens").getAttribute("fill-opacity"));
const open = () => screen.getAllByTestId("molecule").filter((m) => m.dataset.open === "true").length;

/** Frames taken by hand: each lets 50 ms pass. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return (frames: number) => {
    for (let k = 0; k < frames; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the glasses that darken by themselves", () => {
  it("draws clear glasses, the light over the time and over the warmth, every equation explained", async () => {
    renderWithProviders(<PhotochromPage />);
    expect((await glasses()).textContent).toContain(`21${NBSP}°C`);
    for (const name of [X.view_time, X.view_warmth]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(says(S.darker, "88", "17"));
    expect(open()).toBe(0);
  });

  it("darkens while the time runs, and starts clear again", async () => {
    const pass = fakeFrames();
    renderWithProviders(<PhotochromPage />);
    await glasses();
    const clear = dark();
    press("Start");
    // Four seconds of the run: about a minute for the lens.
    pass(81);
    expect(dark()).toBeGreaterThan(clear + 0.3);
    expect(open()).toBeGreaterThan(20);
    press("Start again");
    expect(dark()).toBeCloseTo(clear, 6);
  }, 60_000);

  it("goes to the end in the sun, then clears in the room", async () => {
    renderWithProviders(<PhotochromPage />);
    await glasses();
    press(X.play.to_the_end);
    expect(status()).toContain(says(S.still, "17"));
    press(X.play.indoors);
    expect(status()).toContain(says(S.lighter, "17", "88"));
    expect(screen.getByRole("button", { name: X.play.indoors })).toHaveAttribute("aria-pressed", "true");
    press(X.play.to_the_end);
    expect(status()).toContain(says(S.clear, "88"));
  });

  it("gets darker in the cold than in the heat", async () => {
    renderWithProviders(<PhotochromPage />);
    await glasses();
    typeIn(`${X.play.temperature} (°C)`, "35");
    press(X.play.to_the_end);
    expect(status()).toContain(says(S.still, "40"));
    typeIn(`${X.play.temperature} (°C)`, "6");
    press(X.play.to_the_end);
    expect(status()).toContain(says(S.still, "9"));
  });

  it("sets up the minute in the sun and the windscreen from their check cases", async () => {
    renderWithProviders(<PhotochromPage />);
    await glasses();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(says(S.darker, "21", "17"));
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(says(S.still, "85"));
    expect(screen.getByRole("button", { name: X.play.windscreen })).toHaveAttribute("aria-pressed", "true");
  });

  it("previews dark glasses, no controls", async () => {
    renderWithProviders(<PhotochromPreview paused />);
    expect(await glasses()).toBeInTheDocument();
    expect(dark()).toBeGreaterThan(0.4);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
