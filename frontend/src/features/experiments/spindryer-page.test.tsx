/**
 * The page of the walking washing machine against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings and every equation explained; on springs the
 * machine runs up through the drum's own rhythm and stands; bolted it walks to the wall, and starts
 * again from its place; the strong damper; nothing on one side; the check cases' "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so the page waits for a press; frames are stepped
 * by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpindryerPage, SpindryerPreview } from "./spindryer-page";

const W = E.spindryer;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing, among whatever else the page announces. */
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });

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

describe("the washing machine that walks", () => {
  it("draws the machine, the forces and the three drums, every equation explained, at rest", async () => {
    renderWithProviders(<SpindryerPage />);
    await scene();
    for (const name of [W.view_chart, W.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toContain(S.still);
    expect(screen.getByText(W.play.never)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/experiments\.[a-z]/);
  });

  it("on springs passes the drum's own rhythm and stands at 1400 turns, 67 N on the cabinet", async () => {
    const run = frames();
    renderWithProviders(<SpindryerPage />);
    await scene();
    press(PLAY.start);
    // The first frame only sets the clock; a hundred turns a minute more each second.
    run(31);
    expect(statuses()).toContain(S.own);
    run(60);
    expect(statuses()).toContain(S.faster);
    run(240);
    expect(statuses()).toContain(fill(S.stands, { force: "67", hold: "188" }));
    setSlider(W.play.rpm, 1000);
    run(2);
    expect(statuses()).toContain(S.slower);
  }, 180_000);

  it("bolted walks to the wall, and starts again from its place", async () => {
    const run = frames();
    renderWithProviders(<SpindryerPage />);
    await scene();
    pick(W.play.mounts.bolted);
    expect(screen.getByText(W.play.no_springs)).toBeInTheDocument();
    setSlider(W.play.rpm, 600);
    press(PLAY.start);
    run(200);
    expect(statuses()).toContain(S.walks);
    setSlider(W.play.rpm, 1400);
    run(100);
    expect(statuses()).toContain(S.jumps);
    run(400);
    expect(statuses()).toContain(fill(S.wall, { wall: "80" }));
    press(PLAY.start);
    expect(statuses()).toContain(S.still);
  }, 180_000);

  it("slips from 641 turns with a strong damper, and runs smoothly with nothing on one side", async () => {
    const run = frames();
    renderWithProviders(<SpindryerPage />);
    await scene();
    setSlider(W.play.damping, 0.7);
    expect(screen.queryByText(W.play.never)).not.toBeInTheDocument();
    expect(screen.getByText("641")).toBeInTheDocument();
    // So damped it swings less in its own time than at a fast spin, and is not said to swing wide.
    press(PLAY.start);
    run(31);
    expect(statuses()).toContain(S.faster);
    expect(statuses()).not.toContain(S.own);
    setSlider(W.play.lump, 0);
    run(10);
    expect(statuses()).toContain(S.even);
  });

  it("sets up the check of the slip: a bolted drum at 400 turns", async () => {
    renderWithProviders(<SpindryerPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[5]));
    expect(screen.getByRole("radio", { name: W.play.mounts.bolted })).toBeChecked();
    expect(sliderText(W.play.rpm)).toMatch(/^400\b/);
    expect(statuses()).toContain(S.still);
  });

  it("previews the machine on its walk, no controls", async () => {
    renderWithProviders(<SpindryerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
