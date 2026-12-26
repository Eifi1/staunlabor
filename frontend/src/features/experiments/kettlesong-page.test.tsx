/**
 * The page of the kettle that roars before it boils, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; silence, the roar, the quiet and the boil as the water
 * is set; the bubbles' width that changes the life and not the loudness; the check cases' "Set it up"; the sound, silent
 * until asked; and the preview.
 *
 * The page is read for a reader who asked for reduced motion: the water stays as cold as it is until it is set or started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KettlesongPage, KettlesongPreview } from "./kettlesong-page";
import { useTried } from "./tried";

const K = E.kettlesong;
const STATUS = K.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: K.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const loudness = () => Number(screen.getByTestId("loudness").getAttribute("width"));

/** What the page's sound handed to a stand-in for the browser's Web Audio: the strength last set, and whether it closed. */
function fakeAudio(): { gains: number[]; closed: number } {
  const heard = { gains: [] as number[], closed: 0 };
  class FakeContext {
    sampleRate = 48_000;
    currentTime = 0;
    destination = {};
    createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
    createBufferSource = () => ({
      buffer: null,
      loop: false,
      connect: () => undefined,
      start: () => undefined,
      stop: () => undefined,
    });
    createBiquadFilter = () => ({
      type: "",
      frequency: { value: 0, setTargetAtTime: () => undefined },
      Q: { value: 0 },
      connect: () => undefined,
    });
    createGain = () => ({
      gain: { value: 0, setTargetAtTime: (value: number) => heard.gains.push(value) },
      connect: () => undefined,
    });
    close = () => {
      heard.closed += 1;
      return Promise.resolve();
    };
  }
  vi.stubGlobal("AudioContext", FakeContext);
  return heard;
}

beforeEach(() => {
  useTried.getState().forget();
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

describe("loud before it boils", () => {
  it("draws the kettle, the loudness and the bubbles' sizes, every equation explained", async () => {
    renderWithProviders(<KettlesongPage />);
    await scene();
    for (const name of [K.view_chart, K.view_size]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(STATUS.silent, { starts: "43" }));
    expect(screen.queryByTestId("bubble")).not.toBeInTheDocument();
    expect(loudness()).toBe(0);
  });

  it("roars, falls quiet, and lets the bubbles come up whole at the boil", async () => {
    renderWithProviders(<KettlesongPage />);
    await scene();
    setSlider(K.play.water, "50");
    await says(fill(STATUS.louder, { loudest: "57" }));
    setSlider(K.play.water, "57");
    await says(STATUS.loudest);
    const most = loudness();
    setSlider(K.play.water, "95");
    await says(STATUS.quieter);
    expect(loudness()).toBeLessThan(most);
    setSlider(K.play.bubble, "4");
    setSlider(K.play.water, "99.5");
    await says(STATUS.whole);
    setSlider(K.play.water, "100");
    await says(STATUS.boils);
    expect(loudness()).toBe(0);
    expect(screen.getAllByTestId("bubble").length).toBeGreaterThan(6);
  });

  it("is as loud with broad bubbles as with narrow ones, and earlier with more power", async () => {
    renderWithProviders(<KettlesongPage />);
    await scene();
    setSlider(K.play.water, "57");
    await says(STATUS.loudest);
    const narrow = loudness();
    setSlider(K.play.bubble, "2");
    await waitFor(() => expect(sliderText(K.play.bubble)).toContain("2.0"));
    expect(loudness()).toBe(narrow);
    setSlider(K.play.power, "1000");
    await says(fill(STATUS.silent, { starts: "69" }));
  });

  it("stands still for a reader who types a temperature while it heats", async () => {
    renderWithProviders(<KettlesongPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    expect(await screen.findByRole("button", { name: "Pause" })).toBeInTheDocument();
    const field = screen.getByRole("textbox", { name: new RegExp(`^${K.play.water}`) });
    act(() => field.focus());
    // Running on, the next frame would write its own temperature over the typed one.
    await waitFor(() => expect(screen.queryByRole("button", { name: "Pause" })).not.toBeInTheDocument());
    fireEvent.change(field, { target: { value: "57" } });
    fireEvent.blur(field);
    await says(STATUS.loudest);
  });

  it("sets up a check case: the kettle at 95 °C", async () => {
    renderWithProviders(<KettlesongPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(STATUS.quieter);
    expect(sliderText(K.play.water)).toContain("95.0");
  });

  it("is silent until asked, then roars as the water warms", async () => {
    const heard = fakeAudio();
    renderWithProviders(<KettlesongPage />);
    await scene();
    expect(heard.gains).toHaveLength(0);
    const sound = screen.getByRole("switch", { name: E.play.sound });
    act(() => fireEvent.click(sound));
    // Cold water makes no noise.
    await waitFor(() => expect(heard.gains.at(-1)).toBe(0));
    setSlider(K.play.water, "57");
    await waitFor(() => expect(heard.gains.at(-1)).toBeCloseTo(0.2, 3));
    act(() => fireEvent.click(sound));
    await waitFor(() => expect(heard.closed).toBe(1));
  });

  it("previews the kettle with bubbles in it, no controls", async () => {
    renderWithProviders(<KettlesongPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getAllByTestId("bubble").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
