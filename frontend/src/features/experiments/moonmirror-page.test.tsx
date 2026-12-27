/**
 * The mirror on the Moon, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; nothing counted before the round trip; a minute's photons and their error; the ground
 * without a mirror; a wider beam that starts the count anew; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until the page's minute is pressed; the frames are the
 * test's own.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonmirrorPage, MoonmirrorPreview } from "./moonmirror-page";
import { figures, tally, type Link } from "./simulate/moonmirror";

const M = E.moonmirror;
const START: Link = {
  target: "apollo15",
  prisms: "dusty",
  distance_km: 385_000,
  beam_arcsec: 1,
  telescope_m: 3.5,
};
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) => {
  const spoken = screen.getAllByRole("status").map((element) => element.textContent);
  expect(spoken).toContain(text);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

/** What the page says of `link` after `seconds` whose photons are more than ten. */
function known(link: Link, seconds: number) {
  const counted = tally(figures(link), seconds);
  return fill(M.play.status.known, {
    pulses: formatNumber(counted.pulses, 0, "en"),
    n: formatNumber(counted.photons, 0, "en"),
    e: formatSig(counted.error_mm ?? Number.NaN, "en", 2),
  });
}

let frames: FrameRequestCallback[] = [];

beforeEach(() => {
  mockExperiments();
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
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

describe("the mirror on the Moon", () => {
  it("draws the way, the bars and the error, every equation explained, and waits", async () => {
    renderWithProviders(<MoonmirrorPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_bars })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(M.play.status.ready);
  });

  it("counts a minute's photons and says how well they tell the distance", async () => {
    renderWithProviders(<MoonmirrorPage />);
    await scene();
    press(M.play.minute);
    await waitFor(() => says(known(START, 60)));
  });

  it("starts anew with a wider beam", async () => {
    renderWithProviders(<MoonmirrorPage />);
    await scene();
    press(M.play.minute);
    setSlider(M.play.beam, "2");
    await waitFor(() => says(M.play.status.ready));
    press(M.play.minute);
    await waitFor(() => says(known({ ...START, beam_arcsec: 2 }, 60)));
  });

  it("counts a few photons from the bare ground, and gives them no error", async () => {
    renderWithProviders(<MoonmirrorPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: M.play.targets.ground })));
    expect(screen.queryByRole("radio", { name: M.play.states.clean })).not.toBeInTheDocument();
    press(M.play.minute);
    const counted = tally(figures({ ...START, target: "ground" }), 60);
    const values = { pulses: formatNumber(counted.pulses, 0, "en"), n: formatSig(counted.photons, "en", 2) };
    await waitFor(() => says(fill(M.play.status.ground, values)));
  });

  it("sets up a check case, a minute of it counted", async () => {
    renderWithProviders(<MoonmirrorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => says(known({ ...START, target: "apollo11" }, 60)));
  });

  it("previews the pulse on its way, no controls", async () => {
    renderWithProviders(<MoonmirrorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
