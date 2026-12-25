/**
 * The page of the satellite that stands still against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the satellite in the dish's beam while the Earth
 * turns; one too low that leaves it; a tilted orbit, a low swarm, a house too far north, one beneath the satellite; a
 * check case's "Set it up"; and the preview. Its frames are the test's own.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GeostationPage, GeostationPreview } from "./geostation-page";
import { useTried } from "./tried";

const G = E.geostation;
const S = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
/** Types `value` into a slider's number: a logarithmic track counts in its own steps. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: G.view_orbit });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

let frames: FrameRequestCallback[] = [];
let now = 0;
function passSeconds(seconds: number) {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the satellite that stands still", () => {
  it("starts with the satellite standing still, every equation explained", async () => {
    renderWithProviders(<GeostationPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: G.view_chart })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.still, { up: "34.5", round: "166" }));
    expect(screen.getByText(fill(G.view.clock, { hours: "0.0" }))).toBeInTheDocument();
  });

  it("keeps it in the dish's beam as the Earth turns, and loses one that flies too low", async () => {
    renderWithProviders(<GeostationPage />);
    await scene();
    passSeconds(6);
    expect(screen.queryByText(fill(G.view.clock, { hours: "0.0" }))).not.toBeInTheDocument();
    expect(screen.getByText(G.view.heard)).toBeInTheDocument();
    press(G.play.presets.low);
    await says(fill(S.leaves, { time: "2.4 h" }));
    expect(screen.getByText(G.view.heard)).toBeInTheDocument();
    passSeconds(6);
    expect(screen.getByText(G.view.unheard)).toBeInTheDocument();
  });

  it("tells a tilted orbit, a low swarm and a satellite that barely wanders", async () => {
    renderWithProviders(<GeostationPage />);
    await scene();
    press(G.play.presets.tilted);
    await says(fill(S.leaves, { time: "115 min" }));
    press(G.play.presets.swarm);
    await says(fill(S.leaves, { time: "2.7 s" }));
    press(G.play.presets.tv);
    typeIn(`${G.play.height} (km)`, "35886");
    await says(S.stays);
    expect(screen.getByText(G.play.westward)).toBeInTheDocument();
  });

  it("finds it below the horizon from the far north and overhead from beneath it", async () => {
    renderWithProviders(<GeostationPage />);
    await scene();
    setSlider(G.play.lat, "85");
    await says(S.below);
    expect(screen.getByText(G.view.unheard)).toBeInTheDocument();
    setSlider(G.play.lat, "0");
    setSlider(G.play.east, "0");
    await says(S.still_overhead);
  });

  it("sets up the check case of the satellite 30° further east", async () => {
    renderWithProviders(<GeostationPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(fill(S.still, { up: "30.3", round: "141" }));
  });

  it("previews the satellite on its way, no controls", async () => {
    renderWithProviders(<GeostationPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
