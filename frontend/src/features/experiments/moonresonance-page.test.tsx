/**
 * The page of the three moons in step against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the angle that rests, that swings when Io starts ahead, that slips through when its
 * lap is too short, and that drifts without the moons' pull; the years' pace; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the moons stand on day 0, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MoonresonancePage, MoonresonancePreview } from "./moonresonance-page";

const X = E.moonresonance;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_sky });

const KEPT = fill(P.status.kept, { off: "0.2" });
const AHEAD_20 = fill(P.status.swings, { low: "159", high: "200", years: "5.6" });

beforeEach(() => {
  mockExperiments();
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

describe("Three moons in step", () => {
  it("draws moons, angle and meeting places, every equation explained, and says that the angle rests", async () => {
    renderWithProviders(<MoonresonancePage />);
    const view = within(await scene());
    for (const name of Object.values<string>(X.moons)) expect(view.getByText(name)).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.day, { value: "0" }))).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.angle, { value: "180" }))).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_angle })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_places })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(KEPT)).toBeInTheDocument();
  });

  it("swings when Io starts ahead, and slips through when its lap is a fifth of a percent short", async () => {
    renderWithProviders(<MoonresonancePage />);
    await scene();
    setSlider(P.ahead, "20");
    expect(await screen.findByText(AHEAD_20)).toBeInTheDocument();
    setSlider(P.ahead, "0");
    setSlider(P.longer, "-0.2");
    expect(await screen.findByText(fill(P.status.lost, { day: "785" }))).toBeInTheDocument();
  });

  it("lets every moon go its own way without the pull", async () => {
    renderWithProviders(<MoonresonancePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("switch", { name: new RegExp(`^${P.pull}`) })));
    expect(await screen.findByText(fill(P.status.alone, { turn: "85" }))).toBeInTheDocument();
  });

  it("changes the caption with the pace", async () => {
    renderWithProviders(<MoonresonancePage />);
    await scene();
    expect(screen.getByText(plain(P.caption_laps))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.pace_years })));
    expect(await screen.findByText(plain(P.caption_years))).toBeInTheDocument();
  });

  it("sets up Io 20 degrees ahead, and the meeting on day 500", async () => {
    renderWithProviders(<MoonresonancePage />);
    const view = within(await scene());
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(AHEAD_20)).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.ahead)).toMatch(/^20/));
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(KEPT)).toBeInTheDocument();
    expect(view.getByText(fill(X.scene.day, { value: "500" }))).toBeInTheDocument();
    expect(screen.getByText(plain(P.caption_years))).toBeInTheDocument();
  });

  it("previews the moons, no controls", async () => {
    renderWithProviders(<MoonresonancePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
