/**
 * The page on motion that hides a change against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the ring standing, turning fast enough and too
 * slowly to hide the change; a ring set to no turning; the visitor's own match, run on faked frames, with each of its
 * outcomes; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing moves until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MotionsilencePage, MotionsilencePreview } from "./motionsilence-page";

const X = E.motionsilence;
const P = X.play;
const M = X.match;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The two cards' own lines: the ring's and the match's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => plain(line.textContent ?? ""));
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const open = () => screen.findByRole("img", { name: X.view });
/** The dots of the first ring or of the match's: how far it has turned, and the first dot's colour. */
const ring = (which: 0 | 1) => {
  const dots = screen.getAllByTestId("dots")[which];
  return { angle: Number(dots.dataset.angle), colour: dots.querySelector("circle")?.getAttribute("fill") };
};

/** The frames the page asks for, given to it by hand: `run(s)` lets so many seconds of real time pass. */
let frames: FrameRequestCallback[] = [];
let time = 0;
const run = (seconds: number) =>
  act(() => {
    // The first frame only sets the loop's clock; a frame counts for 50 ms at the most.
    for (let n = 0; n <= Math.ceil(seconds / 0.05); n++) {
      time += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(time));
    }
  });

beforeEach(() => {
  mockExperiments();
  frames = [];
  time = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the ring whose turning hides the change", () => {
  it("draws the ring, the threshold, the match and the strips, every equation explained", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    for (const name of [X.chart.view, M.view, X.sweet.view]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    expect(screen.getAllByTestId("dots")[0].querySelectorAll("circle")).toHaveLength(24);
    expect(screen.getByTestId("turns").querySelectorAll("rect")).toHaveLength(36);
    // Three in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    expect(statuses()).toEqual([fill(P.status.stands, { period: "4.0" }), plain(M.status.idle)]);
  });

  it("turns at a press, the dots changing on, and stands at the next", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    const before = ring(0);
    press(P.turn);
    expect(statuses()[0]).toBe(fill(P.status.hidden, { speed: "180", threshold: "130.5" }));
    run(1);
    const after = ring(0);
    expect(after.angle).toBeGreaterThan(150);
    expect(after.colour).not.toBe(before.colour);
    press(P.halt);
    run(1);
    expect(ring(0).angle).toBeCloseTo(after.angle, 5);
    expect(ring(0).colour).not.toBe(after.colour);
  });

  it("says that a slow ring does not hide the change", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    press(P.turn);
    setSlider(P.speed, "100");
    await waitFor(() => expect(statuses()[0]).toBe(fill(P.status.seen, { speed: "100", threshold: "130.5" })));
    // A round of twelve seconds is hidden sooner.
    setSlider(P.period, "12");
    await waitFor(() => expect(statuses()[0]).toBe(fill(P.status.hidden, { speed: "100", threshold: "96.7" })));
    setSlider(P.dots, "10");
    await waitFor(() => expect(screen.getAllByTestId("dots")[0].querySelectorAll("circle")).toHaveLength(10));
  });

  it("has nothing to turn or to compare at a turning of naught", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    setSlider(P.speed, "0");
    await waitFor(() => expect(button(P.turn)).toBeDisabled());
    expect(button(M.start)).toBeDisabled();
    expect(statuses()).toEqual([fill(P.status.stands, { period: "4.0" }), plain(M.status.zero)]);
  });

  it("lets the brightness change in place of the colour", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    expect(ring(0).colour).toMatch(/^hsl/);
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.looks.grey })));
    expect(ring(0).colour).toMatch(/^rgb/);
  });
});

describe("the visitor's own match", () => {
  it("turns and stands by turns, and tells how much slower the change looked", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    expect(button(M.slower)).toBeDisabled();
    press(M.start);
    expect(statuses()[1]).toBe(plain(M.status.run));
    // A second and a half at 180° a second.
    run(1.5);
    expect(ring(1).angle).toBeGreaterThan(250);
    // Not before the ring has stood once, too.
    expect(button(M.alike)).toBeDisabled();
    run(2);
    const standing = ring(1);
    run(1);
    expect(ring(1).angle).toBeCloseTo(standing.angle, 5);
    expect(ring(1).colour).not.toBe(standing.colour);
    run(2);
    for (let n = 0; n < 4; n++) press(M.slower);
    press(M.alike);
    expect(statuses()[1]).toBe(fill(M.status.slower, { times: "2.0", speed: "180" }));
    press(M.reset);
    expect(statuses()[1]).toBe(plain(M.status.idle));
  });

  it("tells a true match, one set too fast, and the end of the scale", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    press(M.start);
    run(6.5);
    press(M.alike);
    expect(statuses()[1]).toBe(fill(M.status.same, { speed: "180" }));
    press(M.again);
    run(6.5);
    for (let n = 0; n < 4; n++) press(M.faster);
    expect(button(M.faster)).toBeDisabled();
    press(M.alike);
    expect(statuses()[1]).toBe(fill(M.status.faster, { times: "2.0", speed: "180" }));
    press(M.again);
    run(6.5);
    for (let n = 0; n < 16; n++) press(M.slower);
    expect(button(M.slower)).toBeDisabled();
    press(M.alike);
    expect(statuses()[1]).toBe(fill(M.status.end, { times: "16.0", speed: "180" }));
  });
});

describe("its check cases and its preview", () => {
  it("sets up the check cases", async () => {
    renderWithProviders(<MotionsilencePage />);
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.dots)).toMatch(/^15/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.period)).toMatch(/^2\.0/));
    expect(sliderText(P.dots)).toMatch(/^24/);
  });

  it("previews the ring, no controls", async () => {
    renderWithProviders(<MotionsilencePreview paused />);
    expect(await open()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
