/**
 * The page of the club that takes the swing against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's swing, whose hands slow down; a push
 * from the start, a harder one and a late one; a club little angled; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the whole swing is there at once, and nothing has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GolfswingPage, GolfswingPreview } from "./golfswing-page";

const X = E.golfswing;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line among the regions that announce something. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const START = filled(S.slowing, { deg: "54", head: "47.1", hands: "9.7", top: "10.5" });
const LATE = filled(S.gain, { change: "2.6", head: "49.7", free: "47.1" });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the club that takes the swing", () => {
  it("draws the swing, the speeds, the push's timing and the energy, every equation explained", async () => {
    renderWithProviders(<GolfswingPage />);
    await scene();
    for (const name of [X.view_speeds, X.view_timing, X.view_energy]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(START);
    // The readout beside the swing ends on the line's speed, not a tenth above it.
    expect((await scene()).textContent).toContain("47.1 m/s");
  });

  it("loses speed by a push from the start and gains by a late one", async () => {
    renderWithProviders(<GolfswingPage />);
    await scene();
    press(X.play.way_early);
    expect(status()).toContain(filled(S.loss, { change: "1.3", head: "45.8", free: "47.1" }));
    press(X.play.way_late);
    expect(status()).toContain(LATE);
    press(X.play.way_free);
    expect(status()).toContain(START);
  });

  it("loses more by a hard push from the start with a sharply angled club", async () => {
    renderWithProviders(<GolfswingPage />);
    await scene();
    setSlider(X.play.cock, 60);
    press(X.play.way_early);
    setSlider(X.play.push, 20);
    expect(status()).toContain(filled(S.loss, { change: "5.0", head: "46.2", free: "51.2" }));
    expect(sliderText(X.play.push)).toMatch(/^20\b/);
  });

  it("does not slow the hands with a club little angled", async () => {
    renderWithProviders(<GolfswingPage />);
    await scene();
    setSlider(X.play.cock, 150);
    expect(status()).toContain(filled(S.steady, { deg: "134", head: "37.4", hands: "12.8" }));
  });

  it("sets up the late push of the fourth check", async () => {
    renderWithProviders(<GolfswingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(LATE);
    expect(sliderText(X.play.push)).toMatch(/^15\b/);
  });

  it("previews the swing, no controls", async () => {
    renderWithProviders(<GolfswingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
