/**
 * The page of what a jet engine pushes against, against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings and every equation explained; the fan taken
 * away with the same fuel; the engine in cruise, with the fan and without; the air that streams;
 * the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the page waits for a press; frames are stepped
 * by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JetenginePage, JetenginePreview } from "./jetengine-page";

const W = E.jetengine;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
/** Where the cold air's dots stand. */
const air = async () => (await scene()).querySelector("path")?.getAttribute("d");
const GROUND = fill(S.ground_fan, { air: "386", out: "288", push: "111", bare: "42" });

/** Steps the browser's frames by hand: `run(n)` plays `n` frames of a twentieth of a second. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (n: number) => {
    for (let i = 0; i < n; i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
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

describe("what a jet engine pushes against", () => {
  it("draws the engine, the power and both charts, every equation explained", async () => {
    renderWithProviders(<JetenginePage />);
    await scene();
    for (const name of [W.view_power, W.view_fuel]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // In the background, which is folded until the reader opens it.
    expect(screen.getByLabelText(W.view_thrust)).toBeInTheDocument();
    // Three in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toContain(GROUND);
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("pushes less without the fan, with the same fuel", async () => {
    renderWithProviders(<JetenginePage />);
    await scene();
    press(W.play.fans.bare);
    expect(statuses()).toContain(fill(S.ground_bare, { air: "55", out: "761", push: "42" }));
    press(W.play.fans.page);
    expect(statuses()).toContain(GROUND);
  });

  it("keeps less push in cruise, and says how much of the power moves the plane", async () => {
    renderWithProviders(<JetenginePage />);
    await scene();
    press(W.play.cruise);
    expect(statuses()).toContain(fill(S.flight_fan, { air: "386", in: "237", out: "373", push: "52", share: "78" }));
    press(W.play.fans.bare);
    expect(statuses()).toContain(fill(S.flight_bare, { air: "55", in: "237", out: "797", push: "31", share: "46" }));
    press(W.play.ground);
    setSlider(W.play.bypass, 6);
    expect(statuses()).toContain(GROUND);
  });

  it("lets the air stream in the preview, five frames of it", async () => {
    const run = frames();
    renderWithProviders(<JetenginePreview paused={false} />);
    const before = await air();
    run(5);
    expect(before).toBeTruthy();
    expect(await air()).not.toBe(before);
  });

  it("sets up the check without a fan", async () => {
    renderWithProviders(<JetenginePage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(statuses()).toContain(fill(S.ground_bare, { air: "55", out: "761", push: "42" }));
  });

  it("shows only the engine in the preview", async () => {
    renderWithProviders(<JetenginePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
