/**
 * The page of the little rotor at the back against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings and every equation explained; the cabin held,
 * then with too much load and too much push; the tail rotor stopped, three turns and the picture's
 * stop; two rotors on one mast; the engine off; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the page waits for a press; frames are stepped
 * by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HelicopterPage, HelicopterPreview } from "./helicopter-page";

const W = E.helicopter;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const heading = () => Number(document.querySelector("[data-heading]")?.getAttribute("data-heading"));
const STOPPED = fill(S.stopped, { first: "2.1" });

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

describe("what the little rotor at the back is for", () => {
  it("draws the helicopter held still, the balance, the chart and the ways, every equation explained", async () => {
    renderWithProviders(<HelicopterPage />);
    await scene();
    for (const name of [W.view_balance, W.view_ways]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // The chart stands in the mathematical background, folded up at first, where a role has no name.
    expect(screen.getByLabelText(W.view_chart)).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(statuses()).toContain(S.held);
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("turns right under more load and left under too much push, until the push fits", async () => {
    renderWithProviders(<HelicopterPage />);
    await scene();
    setSlider(W.play.mass, 1200);
    expect(statuses().join(" ")).toContain(S.right.split("{{rate}}")[0]);
    press(W.play.hold);
    expect(statuses()).toContain(S.held);
    setSlider(W.play.push, 1200);
    expect(statuses().join(" ")).toContain(S.left.split("{{rate}}")[0]);
  });

  it("lets the cabin go when the tail rotor stops, and stops the picture after three turns", async () => {
    const run = frames();
    renderWithProviders(<HelicopterPage />);
    await scene();
    pick(W.play.layouts.stopped);
    expect(statuses()).toContain(STOPPED);
    run(21);
    // The first frame only sets the clock: a second on, some 84 degrees to the right.
    expect(heading()).toBeGreaterThan(60);
    expect(heading()).toBeLessThan(100);
    run(60);
    expect(statuses()).toContain(`${STOPPED} ${S.over}`);
    // The running tail rotor starts from rest again.
    pick(W.play.layouts.tail);
    expect(statuses()).toContain(S.held);
    expect(heading()).toBe(0);
  });

  it("needs no push with two rotors, and none without the engine", async () => {
    renderWithProviders(<HelicopterPage />);
    await scene();
    pick(W.play.layouts.pair);
    expect(statuses()).toContain(S.pair);
    expect(screen.getByRole("button", { name: W.play.hold })).toBeDisabled();
    pick(W.play.layouts.tail);
    act(() => fireEvent.click(screen.getByRole("switch", { name: W.play.engine })));
    expect(statuses()).toContain(S.off_push);
    press(W.play.hold);
    expect(statuses()).toContain(S.off);
  });

  it("sets up the check of the first turn", async () => {
    renderWithProviders(<HelicopterPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(statuses()).toContain(STOPPED);
  });

  it("shows only the turning helicopter in the preview", async () => {
    renderWithProviders(<HelicopterPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
