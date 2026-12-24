/**
 * The page "The tone of two black holes" against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the scene, the tone's chart and the trick's, every
 * equation explained; the three things the status says; another pair and one of the reader's
 * own; the run to the touch; the sound, silent until asked and played whole; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChirpPage, ChirpPreview } from "./chirp-page";

const M = E.chirp;
const P = M.play;
/** The play's line under the controls. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.className.includes("text-primary"))?.textContent;
const pair = () => screen.getByRole("combobox", { name: P.pair });
const choose = (name: string) => act(() => fireEvent.change(pair(), { target: { value: name } }));
/** Types a value into a slider's number box, as a reader does on a logarithmic track. */
const typeIn = (name: string, value: string, unit: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: M.view_scene });

/** What the page's sound handed to a stand-in for the browser's Web Audio: the samples of each play. */
function fakeAudio(): Float32Array[] {
  const played: Float32Array[] = [];
  const node = () => ({ connect: () => undefined, gain: { value: 0 } });
  class FakeContext {
    sampleRate = 8000;
    destination = {};
    createGain = node;
    createBuffer = () => ({ copyToChannel: (data: Float32Array) => played.push(data) });
    createBufferSource = () => ({ ...node(), buffer: null, start: () => undefined, stop: () => undefined });
    close = () => Promise.resolve();
  }
  vi.stubGlobal("AudioContext", FakeContext);
  return played;
}

beforeEach(() => mockExperiments());
afterEach(() => vi.unstubAllGlobals());

describe("the tone of two black holes", () => {
  it("draws the scene and both charts, every equation explained, and starts with GW150914 at 35 Hz", async () => {
    renderWithProviders(<ChirpPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_tone })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Six in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(pair()).toHaveValue("gw150914");
    expect(status()).toMatch(/^35(\.0)? Hz: the two circle each other 17\.5 times a second, 919 km apart\./);
    expect(screen.getByText(M.model.hear)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("says that no orbit is stable past 62 Hz, and that the model ends where the two touch", async () => {
    renderWithProviders(<ChirpPage />);
    await scene();
    typeIn(P.tone, "150", "Hz");
    await waitFor(() => expect(status()).toMatch(/^150 Hz, 348 km apart: this close there is no stable orbit/));
    typeIn(P.tone, "9999", "Hz");
    await waitFor(() => expect(status()).toMatch(/^At 323 Hz and 209 km the two touch/));
  });

  it("takes two neutron stars, and a mass changed by hand makes the pair the reader's own", async () => {
    renderWithProviders(<ChirpPage />);
    await scene();
    expect(screen.queryByRole("option", { name: M.pairs.own })).not.toBeInTheDocument();
    choose("gw170817");
    await waitFor(() => expect(status()).toMatch(/^513 Hz/));
    typeIn(P.mass_1_sun, "1", P.suns);
    await waitFor(() => expect(pair()).toHaveValue("own"));
    typeIn(P.mass_2_sun, "1", P.suns);
    // Two light ones touch before the last stable orbit.
    await waitFor(() => expect(screen.getByText(P.last_note)).toBeInTheDocument());
  });

  it("runs on to the touch and stops there", { timeout: 180_000 }, async () => {
    renderWithProviders(<ChirpPage />);
    await scene();
    typeIn(P.tone, "250", "Hz");
    await waitFor(() => expect(status()).toMatch(/^250 Hz/));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await waitFor(() => expect(status()).toMatch(/^At 323 Hz/), { timeout: 60_000 });
    // At its end there is nothing left to run on with: the button starts anew.
    await waitFor(() => expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument());
  });

  it("is silent until asked, and then plays the wave whole, at its real speed", async () => {
    const played = fakeAudio();
    renderWithProviders(<ChirpPage />);
    await scene();
    const listen = () => screen.getByRole("button", { name: P.listen });
    expect(listen()).toBeDisabled();
    act(() => fireEvent.click(screen.getByRole("switch", { name: E.play.sound })));
    await waitFor(() => expect(listen()).toBeEnabled());
    act(() => fireEvent.click(listen()));
    expect(played).toHaveLength(1);
    // From 20 Hz GW150914 has 0.73 s left, 23 waves: so many times it passes naught upwards.
    const [wave] = played;
    expect(wave.length / 8000).toBeCloseTo(0.73, 2);
    const waves = wave.reduce((n, v, i) => n + (i > 0 && wave[i - 1] < 0 && v >= 0 ? 1 : 0), 0);
    expect(Math.abs(waves - 23)).toBeLessThanOrEqual(1);
  });

  it("sets up the check cases: 150 Hz at 35 suns each, and two stars of one sun", async () => {
    renderWithProviders(<ChirpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toMatch(/^150 Hz, 347 km apart/));
    expect(pair()).toHaveValue("own");
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toMatch(/^1,?000 Hz: the two circle each other 500 times a second/));
  });

  it("shows the scene alone in the overview's preview", async () => {
    renderWithProviders(<ChirpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
