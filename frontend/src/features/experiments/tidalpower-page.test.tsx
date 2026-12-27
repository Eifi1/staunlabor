/**
 * The tidal power station's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * a tide on faked frames, opened after the wait and by hand; a number typed, a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TidalpowerPage, TidalpowerPreview } from "./tidalpower-page";

const X = E.tidalpower;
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
const field = (name: string) => screen.getByRole("textbox", { name });
const typeIn = (name: string, value: string) => {
  act(() => fireEvent.change(field(name), { target: { value } }));
  act(() => fireEvent.blur(field(name)));
};
const dam = () => screen.findByRole("img", { name: X.view_scene });
const seaTop = () => Number(screen.getByTestId("sea").getAttribute("y"));

/** Frames taken by hand: each lets 50 ms pass, a step and a half of the tide's 720. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  // As in a browser: a frame called off never comes, or the paused loop would run on.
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

describe("power from ebb and flood", () => {
  it("draws the dam at high water, the tide and the waits, every equation explained", async () => {
    renderWithProviders(<TidalpowerPage />);
    expect(await dam()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_waits })).toBeInTheDocument();
    // Four in the model, two in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(S.top);
    expect(screen.getByTestId("gate-open")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.open })).toBeDisabled();
  });

  it("holds the water, runs the turbines after the wait, and fills again", async () => {
    const pass = fakeFrames();
    renderWithProviders(<TidalpowerPage />);
    await dam();
    const high = seaTop();
    press("Start");
    pass(81);
    expect(status()).toContain(opening(S.hold));
    expect(screen.getByTestId("gate-shut")).toBeInTheDocument();
    expect(seaTop()).toBeGreaterThan(high + 10);
    pass(60);
    expect(status()).toContain(opening(S.run));
    pass(180);
    expect(status()).toContain(opening(S.fill));
    expect(status()).toContain("764");
  }, 60_000);

  it("opens by hand, and the wait is what has passed since high water", async () => {
    const pass = fakeFrames();
    renderWithProviders(<TidalpowerPage />);
    await dam();
    press("Start");
    pass(81);
    press(X.play.open);
    expect(Number((field(`${X.play.wait} (h)`) as HTMLInputElement).value)).toBeCloseTo(2, 0);
    pass(4);
    expect(status()).toContain(opening(S.run));
    expect(screen.getByRole("button", { name: X.play.open })).toBeDisabled();
  }, 60_000);

  it("begins anew at high water with another tide typed in", async () => {
    const pass = fakeFrames();
    renderWithProviders(<TidalpowerPage />);
    await dam();
    press("Start");
    pass(81);
    typeIn(`${X.play.range} (m)`, "4");
    expect(status()).toContain(S.top);
    const high = seaTop();
    pass(10);
    expect(seaTop()).toBe(high);
  }, 60_000);

  it("sets up the basin of nine square kilometres from its check case", async () => {
    renderWithProviders(<TidalpowerPage />);
    await dam();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    expect(Number((field(`${X.play.range} (m)`) as HTMLInputElement).value)).toBe(10);
    expect(Number((field(`${X.play.area} (km²)`) as HTMLInputElement).value)).toBe(9);
  });

  it("previews the turbines at work, no controls", async () => {
    renderWithProviders(<TidalpowerPreview paused />);
    expect(await dam()).toBeInTheDocument();
    expect(screen.getByTestId("gate-shut")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
