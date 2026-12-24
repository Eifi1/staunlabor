/**
 * The page "The beat in the head" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole run tapped on the space bar on
 * faked frames, 10 ms late a beat once alone; a run without taps and Stop; the model's sliders; the check cases' "Set
 * it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TappingPage, TappingPreview } from "./tapping-page";

const C = E.tapping;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the run's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const run = () => screen.findByRole("img", { name: C.view_run });

/** The browser's clock and its frames, stepped by hand. */
let now = 0;
let frames = new Map<number, FrameRequestCallback>();
let handles = 0;
function fakeFrames() {
  now = 1000;
  frames = new Map();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) => {
    handles += 1;
    frames.set(handles, frame);
    return handles;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => void frames.delete(handle));
}
const frameAt = (ms: number) =>
  act(() => {
    now = ms;
    const due = [...frames.values()];
    frames.clear();
    for (const frame of due) frame(ms);
  });
const space = () => act(() => fireEvent.keyDown(window, { code: "Space", key: " " }));

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** The page with its frames faked once it stands; the first click is at 2200 ms, the start's frame at 1000. */
async function started() {
  renderWithProviders(<TappingPage />);
  await run();
  fakeFrames();
  press(C.run.start);
  frameAt(1000);
  return 2200;
}

describe("the beat in the head", () => {
  it("draws the run, the model and the trick, every equation explained", async () => {
    renderWithProviders(<TappingPage />);
    await run();
    for (const name of [C.view_model, C.view_lost]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getAllByTestId("course")).toHaveLength(3);
    // Every tap of the model's first run; none of the visitor's yet.
    expect(screen.getAllByTestId("tap")).toHaveLength(46);
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    const kept = fill(C.play.status.kept, { together: "40", beats: "30", alone: "191", share: "27" });
    expect(statuses()).toEqual([C.run.status.idle, kept]);
  });

  it("reads a whole run: 10 ms late with every beat alone", { timeout: 180_000 }, async () => {
    const zero = await started();
    expect(statuses()[0]).toBe(C.run.status.with_click);
    for (let i = 0; i < 46; i++) {
      frameAt(zero + i * 700 + Math.max(0, i - 15) * 10);
      if (i === 5) {
        expect(screen.getByTestId("lit")).toBeInTheDocument();
        expect(screen.getByText(fill(C.run.progress_click, { k: "6", all: "16" }))).toBeInTheDocument();
      }
      if (i === 20) expect(statuses()[0]).toBe(C.run.status.alone);
      space();
    }
    const last = zero + 45 * 700 + 300;
    frameAt(last + 20);
    frameAt(last + 700);
    await waitFor(() => expect(statuses()[0]).toBe(fill(C.run.status.behind, { beats: "30", ms: "300", share: "43" })));
    // The visitor's taps now stand beside the model's.
    expect(within(await run()).getAllByTestId("tap")).toHaveLength(46);
    expect(screen.getByText(fill(C.run.pace_note, { ms: "700" }))).toBeInTheDocument();
  });

  it("says that a run without taps tells nothing, and stops at once", { timeout: 180_000 }, async () => {
    const zero = await started();
    frameAt(zero + 60 * 700);
    frameAt(zero + 61 * 700);
    await waitFor(() => expect(statuses()[0]).toBe(C.run.status.few));
    press(C.run.start);
    expect(screen.getByRole("button", { name: C.run.pad })).toBeInTheDocument();
    press(C.run.stop);
    expect(screen.queryByRole("button", { name: C.run.pad })).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(C.run.status.idle);
  });

  it("follows the model's settings: a wrong tempo either way, and nothing that scatters", async () => {
    renderWithProviders(<TappingPage />);
    await run();
    const lost = { beats: "30", lost: "420", alone: "191" };
    setSlider(C.play.tempo_pct, "-2");
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.fast, lost)));
    setSlider(C.play.tempo_pct, "2");
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.slow, lost)));
    setSlider(C.play.tempo_pct, "0");
    setSlider(C.play.clock_pct, "0");
    setSlider(C.play.hand_ms, "0");
    await waitFor(() => expect(statuses()[1]).toBe(C.play.status.exact));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TappingPage />);
    await run();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(statuses()[1]).toBe(fill(C.play.status.fast, { beats: "30", lost: "746", alone: "191" })),
    );
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(statuses()[1]).toBe(fill(C.play.status.kept, { together: "40", beats: "30", alone: "191", share: "27" })),
    );
  });

  it("previews the model's taps, no controls", async () => {
    renderWithProviders(<TappingPreview paused />);
    // It starts at beat 30: thirty-one taps have fallen.
    expect(within(await run()).getAllByTestId("tap")).toHaveLength(31);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
