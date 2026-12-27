/**
 * Far thunder's page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the flash moved near and far and the air made dry; the check cases' "Set it up"; the noise, silent until asked and
 * weaker in the high octaves the farther off; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DistantthunderPage, DistantthunderPreview } from "./distantthunder-page";
import { useTried } from "./tried";

const W = E.distantthunder;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const status = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: W.view_lanes });
/** Presses a distance's button; its name has hard spaces, which are compared as plain ones. */
const press = (distance: string) => {
  const wanted = fill(W.play.place, { distance });
  act(() => fireEvent.click(screen.getByRole("button", { name: (name) => plain(name) === wanted })));
};

/** What the page's sound handed to a stand-in for the browser's Web Audio: every octave's gain, last set. */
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
    createBiquadFilter = () => ({ type: "", frequency: { value: 0 }, Q: { value: 0 }, connect: () => undefined });
    createGain = () => {
      const at = heard.gains.push(0) - 1;
      const setTargetAtTime = (value: number) => {
        heard.gains[at] = value;
      };
      return { gain: { value: 0, setTargetAtTime }, connect: () => undefined };
    };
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
  // Whoever wants no motion: what is read here does not wait for a frame.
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

describe("the thunder that only rumbles from afar", () => {
  it("draws the tones, the octaves and the reach, every equation explained", async () => {
    renderWithProviders(<DistantthunderPage />);
    const lanes = await scene();
    expect(screen.getByRole("img", { name: W.view_bands })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_reach })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(W.play.status.cut, { delay: "14.6", hz: "750", bass: "95" }));
    expect(plain(lanes.textContent ?? "")).toContain("5.0 km · 14.6 s");
    expect(plain(lanes.textContent ?? "")).toContain("95 %");
  });

  it("lets every tone through near by and hardly more than the bass from 20 km", async () => {
    renderWithProviders(<DistantthunderPage />);
    await scene();
    press("100 m");
    await says(fill(W.play.status.all, { delay: "0.3" }));
    press("20 km");
    await says(fill(W.play.status.cut, { delay: "58.3", hz: "230", bass: "81" }));
  });

  it("swallows more in dry air", async () => {
    renderWithProviders(<DistantthunderPage />);
    await scene();
    setSlider(W.play.humidity, 10);
    await says(fill(W.play.status.cut, { delay: "14.6", hz: "480", bass: "81" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<DistantthunderPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(W.play.celsius)).toMatch(/^10/));
    expect(sliderText(W.play.humidity)).toMatch(/^100/);
    expect(sliderText(W.play.distance)).toMatch(/^10\.0/);
  });

  it("is silent until asked, then takes the highest octaves away as the flash moves off", async () => {
    const heard = fakeAudio();
    renderWithProviders(<DistantthunderPage />);
    await scene();
    expect(heard.gains).toHaveLength(0);
    const sound = screen.getByRole("switch", { name: E.play.sound });
    act(() => fireEvent.click(sound));
    await waitFor(() => expect(heard.gains).toHaveLength(8));
    press("100 m");
    await waitFor(() => expect(heard.gains[7]).toBeGreaterThan(0));
    const near = [...heard.gains];
    press("5 km");
    await waitFor(() => expect(heard.gains[7]).toBeLessThan(near[7] / 1000));
    expect(heard.gains[0]).toBeGreaterThan(near[0] / 2);
    act(() => fireEvent.click(sound));
    await waitFor(() => expect(heard.closed).toBe(1));
  });

  it("previews the tones, no controls", async () => {
    renderWithProviders(<DistantthunderPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
