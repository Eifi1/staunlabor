/**
 * The flush's page against the engine's defaults (`src/test/experiments.ts`): the drawing, every equation explained; the quick flush
 * on faked frames, the slow one that only spills over; the sliders, the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlushPage, FlushPreview } from "./flush-page";

const X = E.flush;
const S = X.play.status;
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
/** A status line up to its first figure. */
const opening = (words: string) => words.split("{{")[0].trim();
const press = (name: string | RegExp) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const toilet = () => screen.findByRole("img", { name: X.view_scene });
const surface = () => Number(screen.getByTestId("tank-water").getAttribute("y"));

/** Frames taken by hand: each lets 50 ms pass. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  // Only one loop asks for frames here: calling one off empties the queue, or a stopped flush would run on.
  vi.stubGlobal("cancelAnimationFrame", () => {
    waiting = [];
  });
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

describe("the flush that stops itself", () => {
  it("draws the toilet with a full tank and the level's chart, every equation explained", async () => {
    renderWithProviders(<FlushPage />);
    expect(await toilet()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_levels })).toBeInTheDocument();
    // Four in the model, three in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(S.ready);
    expect(screen.queryByTestId("full-tube")).not.toBeInTheDocument();
  });

  it("fills the tube when quick, empties the bowl, lets air in and shuts the tap", async () => {
    const pass = fakeFrames();
    renderWithProviders(<FlushPage />);
    await toilet();
    const full = surface();
    press(X.play.quick);
    // One and a quarter seconds of the flush, at half its speed.
    pass(51);
    expect(screen.getByTestId("full-tube")).toBeInTheDocument();
    expect(status()).toContain(opening(S.siphon));
    expect(surface()).toBeGreaterThan(full + 40);
    pass(80);
    expect(screen.queryByTestId("full-tube")).not.toBeInTheDocument();
    expect(status()).toContain(S.broken);
    pass(170);
    expect(status()).toContain(S.done_full);
    expect(surface()).toBeCloseTo(full, 0);
  }, 60_000);

  it("only spills over the edge when slow", async () => {
    const pass = fakeFrames();
    renderWithProviders(<FlushPage />);
    await toilet();
    press(X.play.slow);
    pass(51);
    expect(status()).toContain(opening(S.rising));
    pass(120);
    expect(status()).toContain(opening(S.over));
    expect(screen.queryByTestId("full-tube")).not.toBeInTheDocument();
    pass(180);
    expect(status()).toContain(S.done_over);
  }, 60_000);

  it("begins anew with another valve typed in", async () => {
    const pass = fakeFrames();
    renderWithProviders(<FlushPage />);
    await toilet();
    const full = surface();
    press("Start");
    pass(21);
    expect(surface()).toBeGreaterThan(full);
    typeIn(`${X.play.valve} (mm)`, "50");
    expect(status()).toContain(S.ready);
    expect(surface()).toBe(full);
    pass(10);
    expect(surface()).toBe(full);
  }, 60_000);

  it("sets up the maker's tank from its check case", async () => {
    renderWithProviders(<FlushPage />);
    await toilet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(screen.getByRole("textbox", { name: `${X.play.bore} (mm)` })).toHaveValue("55");
    expect(screen.getByRole("textbox", { name: `${X.play.level} (mm)` })).toHaveValue("110");
  });

  it("previews the siphon at work, no controls", async () => {
    renderWithProviders(<FlushPreview paused />);
    expect(await toilet()).toBeInTheDocument();
    expect(screen.getByTestId("full-tube")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
