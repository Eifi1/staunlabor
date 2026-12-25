/**
 * The page "The cube that flips by itself" against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; a whole minute pressed on the space bar on
 * faked frames, a minute without a press and one with too few, Stop; the model's sliders; the check cases' "Set it
 * up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NeckercubePage, NeckercubePreview } from "./neckercube-page";

const C = E.neckercube;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the visitor's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
/** Presses the first button of that name: the visitor's card comes before the model's, which has a Start too. */
const press = (name: string) => act(() => fireEvent.click(screen.getAllByRole("button", { name })[0]));
const cube = () => screen.findByRole("img", { name: C.view_cube });
const NEEDS = fill(C.play.status.needs, { mean: "4.8", shape: "3.7" });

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

/** The page with its frames faked once it stands, and the minute begun at 1000 ms. */
async function started() {
  renderWithProviders(<NeckercubePage />);
  await cube();
  fakeFrames();
  press(C.run.start);
  frameAt(1000);
}

/** Presses at the seconds given, then the minute's end. */
function minute(presses: readonly number[]) {
  for (const s of presses) {
    frameAt(1000 + s * 1000);
    space();
  }
  frameAt(61_100);
  frameAt(61_700);
}

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the cube that flips by itself", () => {
  it("draws the cube, the model, its waits and the trick, every equation explained", async () => {
    renderWithProviders(<NeckercubePage />);
    await cube();
    for (const name of [C.view_model, C.view_waits, C.view_causes])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    expect(screen.getAllByTestId("course")).toHaveLength(4);
    expect(screen.getAllByTestId("gamma")).toHaveLength(1);
    const causes = screen.getAllByTestId("cause").map((row) => row.textContent);
    ["0", "5", "127"].forEach((n, row) => expect(causes[row]).toContain(fill(C.causes.flips, { n })));
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toEqual([C.run.status.idle, NEEDS]);
  });

  it("reads a whole minute: fifteen presses, four seconds apart", { timeout: 180_000 }, async () => {
    await started();
    expect(statuses()[0]).toBe(C.run.status.on_look);
    minute(Array.from({ length: 15 }, (_, k) => 2 + 4 * k));
    await waitFor(() => expect(statuses()[0]).toBe(fill(C.run.status.found, { n: "15", mean: "4.0", people: "14.8" })));
    expect(screen.getByRole("img", { name: C.view_yours })).toBeInTheDocument();
  });

  it("says what no press and too few mean, and stops at once", { timeout: 180_000 }, async () => {
    await started();
    minute([]);
    await waitFor(() => expect(statuses()[0]).toBe(C.run.status.none));
    press(C.run.start);
    expect(screen.getByRole("button", { name: C.run.pad })).toBeInTheDocument();
    press(C.run.stop);
    expect(screen.queryByRole("button", { name: C.run.pad })).not.toBeInTheDocument();
    expect(statuses()[0]).toBe(C.run.status.idle);
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.run.task_hurry })));
    press(C.run.start);
    frameAt(1000);
    expect(statuses()[0]).toBe(C.run.status.on_hurry);
    minute([10, 20, 30]);
    await waitFor(() => expect(statuses()[0]).toBe(fill(C.run.status.few, { n: "3", people: "23.7", needed: "7" })));
    expect(screen.queryByRole("img", { name: C.view_yours })).not.toBeInTheDocument();
  });

  it("follows the model's settings: still, seldom, a clock, and a clock jolted", async () => {
    renderWithProviders(<NeckercubePage />);
    await cube();
    setSlider(C.play.noise, "0");
    await waitFor(() => expect(statuses()[1]).toBe(C.play.status.still));
    setSlider(C.play.fatigue, "1");
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.clock, { mean: "4.9" })));
    setSlider(C.play.noise, "0.1");
    await waitFor(() =>
      expect(statuses()[1]).toBe(fill(C.play.status.both, { mean: "1.3", shape: "6.7", own: "4.9" })),
    );
    setSlider(C.play.fatigue, "0");
    setSlider(C.play.noise, "0.15");
    await waitFor(() => expect(statuses()[1]).toBe(C.play.status.seldom));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<NeckercubePage />);
    await cube();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toBe(C.play.status.still));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(statuses()[1]).toBe(fill(C.play.status.clock, { mean: "12.8" })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(statuses()[1]).toBe(NEEDS));
  });

  it("previews the model's cube, no controls", async () => {
    renderWithProviders(<NeckercubePreview paused />);
    expect(await screen.findByRole("img", { name: C.view_model })).toBeInTheDocument();
    expect(screen.getAllByTestId("course")).toHaveLength(4);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
