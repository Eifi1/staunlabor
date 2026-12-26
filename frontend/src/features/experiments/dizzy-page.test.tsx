/**
 * The page on dizziness against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the ride's figures; a ballet dancer's; a ride so slow and a brake so long that
 * nothing is felt; the ride run to its end on faked frames, in the status line's words; the brake put on by hand; a
 * check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing moves until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DizzyPage, DizzyPreview } from "./dizzy-page";

const X = E.dizzy;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
/** Types a value into a slider's field. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
/** Buttons are found by their name with plain spaces: a figure stands before its unit with a hard one. */
const press = (name: string) =>
  act(() => fireEvent.click(screen.getByRole("button", { name: (words) => words.replaceAll("\u00a0", " ") === name })));
const scene = () => screen.findByRole("img", { name: X.view });
const said = (chair: string, felt: string) => screen.findByText(`${chair} ${felt}`);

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

describe("the turning felt after the stop", () => {
  it("draws the chair, the feeling and both charts, every equation explained", async () => {
    renderWithProviders(<DizzyPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_after })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.turns_note, { felt: "2.2" }))).toBeInTheDocument();
    expect(await said(P.status.stands, P.status.nothing)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.stop })).toBeDisabled();
  });

  it("takes a ballet dancer's feeling at a button", async () => {
    renderWithProviders(<DizzyPage />);
    await scene();
    press(fill(P.dancers, { tau: "7.24" }));
    expect(sliderText(P.tau)).toMatch(/^7\.24/);
    expect(screen.getByText(fill(P.turns_note, { felt: "1.8" }))).toBeInTheDocument();
  });

  it("is felt turning, then not, then backwards, though the chair stands", async () => {
    renderWithProviders(<DizzyPage />);
    await scene();
    type(P.turn, "s", "40");
    run(2);
    expect(await said(P.status.turns, P.status.on)).toBeInTheDocument();
    // 35 s of the ride: felt no more since 31 s, the brake at 40 s.
    run(6.75);
    expect(await said(P.status.turns, P.status.nothing)).toBeInTheDocument();
    run(2.5);
    expect(await said(P.status.stands, P.status.back)).toBeInTheDocument();
    run(15);
    expect(await said(P.status.stands, P.status.nothing)).toBeInTheDocument();
  }, 180_000);

  it("brakes when the reader says so", async () => {
    renderWithProviders(<DizzyPage />);
    await scene();
    type(P.brake, "s", "10");
    run(2);
    press(P.stop);
    // About 8 s at four times the pace, never the sixty that were set.
    expect(Number.parseFloat(sliderText(P.turn) ?? "")).toBeLessThan(12);
    run(1);
    expect(await screen.findByText(new RegExp(P.status.brakes.replace(".", "\\.")))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.stop })).toBeDisabled();
  });

  it("sets a check case up: ten seconds of turning, ten of braking", async () => {
    renderWithProviders(<DizzyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.turn)).toMatch(/^10/);
    expect(sliderText(P.brake)).toMatch(/^10/);
    expect(screen.getByText(fill(P.turns_note, { felt: "1.6" }))).toBeInTheDocument();
  });

  it("previews the stop, no controls", async () => {
    renderWithProviders(<DizzyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
