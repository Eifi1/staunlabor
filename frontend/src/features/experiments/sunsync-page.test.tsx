/**
 * The clock-keeping satellite's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; straight over the poles, earlier every day; the
 * button that tilts the orbit so that the time stays, and that the day of the year then no longer matters; the station;
 * a height without a tilt; an orbit in the equator; a latitude never crossed; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the year stands still until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SunsyncPage, SunsyncPreview } from "./sunsync-page";

const X = E.sunsync;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const equator = (time: string) => fill(X.drawing.equator, { time });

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

describe("the satellite that keeps to the clock", () => {
  it("draws the year and both charts, every equation explained, and comes earlier every day over the poles", async () => {
    renderWithProviders(<SunsyncPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_lap })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_tilt })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.early_round, { min: "3.9", days: "365" }))).toBeInTheDocument();
    expect(screen.getByText(equator("10:30"))).toBeInTheDocument();
    setSlider(P.day, "100");
    expect(await screen.findByText(equator("3:56"))).toBeInTheDocument();
  });

  it("keeps the time all year once the orbit is tilted to fit", async () => {
    renderWithProviders(<SunsyncPage />);
    await scene();
    press(P.fit);
    expect(await screen.findByText(P.status.exact)).toBeInTheDocument();
    expect(sliderText(P.tilt)).toMatch(/^98\.54/);
    setSlider(P.day, "200");
    expect(await screen.findByText(equator("10:30"))).toBeInTheDocument();
    const place = fill(P.lat_n, { n: "47" });
    expect(screen.getByText(fill(P.place_line, { place, south: "11:07", north: "21:53" }))).toBeInTheDocument();
  });

  it("nearly keeps it with Sentinel-2's real tilt, and wanders in two months as a station", async () => {
    renderWithProviders(<SunsyncPage />);
    await scene();
    pick(P.orbits.sentinel);
    expect(await screen.findByText(fill(P.status.kept, { min: "13" }))).toBeInTheDocument();
    pick(P.orbits.station);
    expect(await screen.findByText(fill(P.status.early_round, { min: "24.0", days: "60" }))).toBeInTheDocument();
    setSlider(P.latitude, "60");
    const place = fill(P.lat_n, { n: "60" });
    expect(await screen.findByText(fill(P.place_none, { place }))).toBeInTheDocument();
  });

  it("has no tilt to offer above the limit, and no time to keep in the equator", async () => {
    renderWithProviders(<SunsyncPage />);
    await scene();
    setSlider(P.height, "6500");
    expect(await screen.findByText(new RegExp(P.status.none.replace(".", "\\.")))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.fit })).toBeDisabled();
    setSlider(P.tilt, "180");
    expect(await screen.findByText(P.status.flat)).toBeInTheDocument();
  });

  it("sets a check case up: the orbit that turns the wrong way", async () => {
    renderWithProviders(<SunsyncPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(fill(P.status.early_round, { min: "18.7", days: "77" }))).toBeInTheDocument();
    expect(sliderText(P.height)).toMatch(/^800/);
  });

  it("previews the orbit that follows the Sun, no controls", async () => {
    renderWithProviders(<SunsyncPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(equator("10:30"))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
