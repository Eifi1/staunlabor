/**
 * Two songs in one line, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): both drawings
 * and every equation explained; every line of the status with a setting that gives it; the lines and the songs one can choose; the
 * sound off until switched on, a song by itself, and the reader's own marks; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the tones stand until the sound starts them; Web Audio is a stand-in that
 * keeps the pitches it was asked for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SplittunePage, SplittunePreview } from "./splittune-page";

const X = E.splittune;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const tones = (join: keyof typeof X.view_tones) => screen.findByRole("img", { name: X.view_tones[join] });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Whether the page's own line says both sentences: the kit's tiles have status regions of their own. */
const says = (lines: string, tempo: string) => {
  const wanted = plain(`${lines} ${tempo}`);
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(wanted);
};

/** The pitches of the tones handed to the audio clock. */
let pitches: number[] = [];
const param = () => ({ value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} });

class FakeAudioContext {
  currentTime = 0;
  destination = {};
  createOscillator() {
    const frequency = param();
    return { type: "", frequency, connect: () => {}, start: () => pitches.push(frequency.value), stop: () => {} };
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

describe("two songs in one line", () => {
  it("draws the tones and the scale, explains every equation, and begins with a jumble", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    expect(screen.getByRole("img", { name: X.view_scale })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(fill(P.lines.swapped, { swapped: "7" }), fill(P.tempo.some, { pace: "8.0", torn: "14" }));
  });

  it("lets both songs out an octave up, where every step is too wide", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    press(P.scenes.octave);
    says(P.lines.apart, fill(P.tempo.every, { pace: "8.0" }));
    expect(sliderText(P.shift)).toMatch(/^12\b/);
    press(P.scenes.jumble);
    expect(sliderText(P.shift)).toMatch(/^0\b/);
  });

  it("names a shared tone, and songs that come free while their ranges still overlap", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    setSlider(P.shift, 7);
    says(fill(P.lines.level, { level: "2" }), fill(P.tempo.some, { pace: "8.0", torn: "26" }));
    pick(P.songs.lamb);
    setSlider(P.shift, 6);
    says(P.lines.clear, fill(P.tempo.some, { pace: "8.0", torn: "24" }));
  });

  it("can hold the jumble as one line when it goes slowly", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    setSlider(P.gap, 200);
    says(fill(P.lines.swapped, { swapped: "7" }), fill(P.tempo.none, { pace: "5.0" }));
  });

  it("joins the tones as they are played, the nearest ones, or each song", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    pick(P.joins.near);
    await tones("near");
    pick(P.joins.songs);
    await tones("songs");
  });

  it("is silent until the sound is switched on, and then takes the reader's marks", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    press(P.scenes.octave);
    expect(screen.getByRole("button", { name: P.mark })).toBeDisabled();
    expect(pitches).toEqual([]);
    act(() => fireEvent.click(screen.getByRole("switch", { name: E.play.sound })));
    // "Frère Jacques" begins on C4.
    expect(pitches[0]).toBeCloseTo(261.63, 1);
    press(P.mark);
    const marked = plain(fill(P.marked, { marks: "1", last: "5" }));
    expect(screen.getByText((_, node) => node?.tagName === "P" && plain(node.textContent) === marked)).toBeVisible();
    pick(P.hears.second);
    expect(screen.getByRole("button", { name: P.mark })).toBeDisabled();
    press(P.clear);
    expect(screen.queryByRole("button", { name: P.clear })).not.toBeInTheDocument();
  });

  it("sets up the lamb where it comes free", async () => {
    renderWithProviders(<SplittunePage />);
    await tones("played");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    says(P.lines.clear, fill(P.tempo.some, { pace: "8.0", torn: "24" }));
    expect(screen.getByRole("radio", { name: P.songs.lamb })).toBeChecked();
    expect(sliderText(P.shift)).toMatch(/^6\b/);
  });

  it("previews two songs apart, no controls", async () => {
    renderWithProviders(<SplittunePreview paused />);
    expect(await tones("near")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
