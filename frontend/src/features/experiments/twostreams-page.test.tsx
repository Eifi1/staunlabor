/**
 * The page on one tune becoming two against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): both
 * drawings and every equation explained; the gallop, the middle and two voices by the buttons and the sliders; what one follows
 * counting only in the middle; the sound off until switched on, and the reader's own reports; the check cases' "Set it up"; the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so the tones stand until the sound starts them; Web Audio is a stand-in that
 * keeps the pitches it was asked for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TwostreamsPage, TwostreamsPreview } from "./twostreams-page";

const X = E.twostreams;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const says = (kind: keyof typeof P.status, pace: string) => fill(P.status[kind], { pace });
const reported = (marks: number, fitting: number) =>
  fill(P.reported, { marks: String(marks), fitting: String(fitting) });
const strip = (heard: keyof typeof X.view_strip) => screen.findByRole("img", { name: X.view_strip[heard] });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** The pitches of the tones handed to the audio clock. */
let pitches: number[] = [];
const param = () => ({ value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} });

class FakeAudioContext {
  currentTime = 0;
  destination = {};
  createOscillator() {
    const frequency = param();
    return { frequency, connect: () => {}, start: () => pitches.push(frequency.value), stop: () => {} };
  }
  createGain() {
    return { gain: param(), connect: () => {} };
  }
  close() {
    return Promise.resolve();
  }
}

beforeEach(() => {
  pitches = [];
  mockExperiments();
  vi.stubGlobal("AudioContext", FakeAudioContext);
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

describe("one tune becomes two", () => {
  it("draws the tones and the chart, explains every equation, and begins with a gallop", async () => {
    renderWithProviders(<TwostreamsPage />);
    await strip("gallop");
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(screen.getByText(says("whole", "4.0"))).toBeInTheDocument();
  });

  it("falls apart when it goes fast, whatever one follows", async () => {
    renderWithProviders(<TwostreamsPage />);
    await strip("gallop");
    press(P.scenes.fast);
    await strip("voices");
    expect(screen.getByText(says("voices", "9.1"))).toBeInTheDocument();
    pick(P.ways.voice);
    expect(screen.getByText(says("voices", "9.1"))).toBeInTheDocument();
  });

  it("leaves the choice to the listener in the middle", async () => {
    renderWithProviders(<TwostreamsPage />);
    await strip("gallop");
    press(P.scenes.middle);
    expect(screen.getByText(says("whole", "5.6"))).toBeInTheDocument();
    pick(P.ways.voice);
    await strip("voices");
    expect(screen.getByText(says("voice", "5.6"))).toBeInTheDocument();
  });

  it("stays a gallop with the tones less than a semitone apart", async () => {
    renderWithProviders(<TwostreamsPage />);
    await strip("gallop");
    press(P.scenes.fast);
    setSlider(P.interval, 0.5);
    expect(await screen.findByText(says("gallop", "9.1"))).toBeInTheDocument();
    expect(screen.getByText(P.splits_never)).toBeInTheDocument();
  });

  it("is silent until the sound is switched on, and then takes the reader's reports", async () => {
    renderWithProviders(<TwostreamsPage />);
    await strip("gallop");
    press(P.scenes.fast);
    expect(screen.getByRole("button", { name: P.heard_gallop })).toBeDisabled();
    expect(pitches).toEqual([]);
    act(() => fireEvent.click(screen.getByRole("switch", { name: E.play.sound })));
    expect(pitches[0]).toBeCloseTo(1498.3, 1);
    press(P.heard_voices);
    expect(screen.getByText(reported(1, 1))).toBeInTheDocument();
    press(P.heard_gallop);
    expect(screen.getByText(reported(2, 1))).toBeInTheDocument();
    press(P.clear);
    expect(screen.getByText(P.report_none)).toBeInTheDocument();
  });

  it("sets up the octave that is about to break", async () => {
    renderWithProviders(<TwostreamsPage />);
    await strip("gallop");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(says("whole", "5.6"))).toBeInTheDocument();
    expect(sliderText(P.gap)).toMatch(/^180\b/);
    expect(sliderText(P.interval)).toMatch(/^12\.0\b/);
  });

  it("previews two voices, no controls", async () => {
    renderWithProviders(<TwostreamsPreview paused />);
    expect(await strip("voices")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
