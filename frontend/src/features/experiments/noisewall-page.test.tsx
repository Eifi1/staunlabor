/**
 * The noise wall's page against the engine's defaults (`src/test/experiments.ts`): the three drawings, every
 * equation explained; a deep and a high tone; the ear that sees over the wall; the check cases' "Set it up"; the
 * sound, silent until asked and quieter with the wall; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NoisewallPage, NoisewallPreview } from "./noisewall-page";
import { useTried } from "./tried";

const W = E.noisewall;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the wall the noise comes round", () => {
  it("draws the waves, the octaves and the detour, every equation explained", async () => {
    renderWithProviders(<NoisewallPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_bands })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_detour })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.shadow, { detour: "53 cm", hz: "125", loss: "10.3", share: "9.3" }));
    expect(screen.getByText(W.play.caption)).toBeInTheDocument();
  });

  it("lets a high tone lose all the model grants, and draws only some of its crests", async () => {
    renderWithProviders(<NoisewallPage />);
    await scene();
    choose("4000");
    await says(fill(S.most, { detour: "53 cm", hz: "4000", loss: "20.0" }));
    expect(screen.getByText(fill(W.play.caption_some, { step: "16" }))).toBeInTheDocument();
    choose("63");
    await says(fill(S.shadow, { detour: "53 cm", hz: "63", loss: "8.4", share: "14" }));
  });

  it("tells the ear that sees over the wall what it still loses", async () => {
    renderWithProviders(<NoisewallPage />);
    await scene();
    setSlider(W.play.ear, "12");
    await says(fill(S.seen, { hz: "125", loss: "4.4" }));
    choose("4000");
    await says(fill(S.nothing, { hz: "4000" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<NoisewallPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(W.play.wall)).toMatch(/^1\.0/));
    await waitFor(() => expect(status().join(" ")).toContain("4.8 dB"));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(W.play.speed)).toMatch(/^70/));
  });

  it("is silent until asked, then plays every octave weaker with the wall than without", async () => {
    const heard = fakeAudio();
    renderWithProviders(<NoisewallPage />);
    await scene();
    expect(heard.gains).toHaveLength(0);
    const sound = screen.getByRole("switch", { name: E.play.sound });
    act(() => fireEvent.click(sound));
    await waitFor(() => expect(heard.gains).toHaveLength(8));
    const behind = [...heard.gains];
    choose(W.play.places.open);
    // How strong each octave comes out is measured in `noisewall-filters.test.ts`.
    await waitFor(() => expect(heard.gains.every((gain, i) => gain > behind[i])).toBe(true));
    act(() => fireEvent.click(sound));
    await waitFor(() => expect(heard.closed).toBe(1));
  });

  it("previews the waves, no controls", async () => {
    renderWithProviders(<NoisewallPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
