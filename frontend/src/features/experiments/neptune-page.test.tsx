/**
 * The reckoned planet's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start that makes it worse; no planet; the search that finds Neptune's place;
 * Bode's distance that leaves as little and points elsewhere; the fitting mass; the year; a check case's "Set it up";
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so the years stand still until they are started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { NeptunePage, NeptunePreview } from "./neptune-page";

const X = E.neptune;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Words that stand in a line with others. */
const within = (words: string) => screen.findByText((text) => text.includes(words));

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

describe("the planet found by reckoning", () => {
  it("draws the planets and the three charts, every equation explained, and starts with a planet that helps nothing", async () => {
    renderWithProviders(<NeptunePage />);
    await scene();
    for (const name of [X.view_errors, X.view_left, X.view_valley]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.worse, { left: "11.4", none: "7.3" }))).toBeInTheDocument();
    expect(await within(P.no_mass)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.fit })).toBeDisabled();
  });

  it("leaves the unexplained errors standing without a planet", async () => {
    renderWithProviders(<NeptunePage />);
    await scene();
    pick(P.planets.none);
    expect(await screen.findByText(fill(P.status.none, { none: "7.3" }))).toBeInTheDocument();
    expect(screen.getByText(X.drawing.none)).toBeInTheDocument();
  });

  it("finds Neptune's place all round at Neptune's distance", async () => {
    renderWithProviders(<NeptunePage />);
    await scene();
    press(P.search);
    expect(await screen.findByText(fill(P.status.found, { left: "1.0", none: "7.3" }))).toBeInTheDocument();
    expect(sliderText(P.direction)).toMatch(/^326\.5/);
    expect(sliderText(P.mass)).toMatch(/^18\.2/);
    expect(await within(fill(P.beside, { deg: "0.9" }))).toBeInTheDocument();
    expect(await within(fill(P.overtaken, { year: "1823" }))).toBeInTheDocument();
  });

  it("leaves as little at Bode's distance, in another direction", async () => {
    renderWithProviders(<NeptunePage />);
    await scene();
    pick(P.planets.bode);
    expect(await screen.findByText(fill(P.status.found, { left: "1.0", none: "7.3" }))).toBeInTheDocument();
    expect(await within(fill(P.beside, { deg: "17.6" }))).toBeInTheDocument();
    pick(P.planets.neptune);
    expect(await within(P.there)).toBeInTheDocument();
  });

  it("offers the mass that fits a direction, and says when it explains only a part", async () => {
    renderWithProviders(<NeptunePage />);
    await scene();
    setSlider(P.direction, "310");
    press(P.fit);
    expect(await screen.findByText(fill(P.status.better, { left: "3.9", none: "7.3" }))).toBeInTheDocument();
    // By 1847 Uranus has overtaken it.
    setSlider(P.since, "67");
    expect(await screen.findByText(X.drawing.behind)).toBeInTheDocument();
    expect(screen.getByText("1847")).toBeInTheDocument();
  });

  it("sets a check case up: Neptune as it is", async () => {
    renderWithProviders(<NeptunePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(await within(P.there)).toBeInTheDocument();
    expect(sliderText(P.mass)).toMatch(/^17\.2|^17\.1/);
  });

  it("previews Uranus overtaking the planet, no controls", async () => {
    renderWithProviders(<NeptunePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("1808")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
