/**
 * The bulging ball's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the evenly filled Earth, too flat; the button
 * that puts as much into the middle as the measurement asks for; all in the middle, too round; a day too short for
 * any shape; Jupiter; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the ball stands still until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EarthbulgePage, EarthbulgePreview } from "./earthbulge-page";

const X = E.earthbulge;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no value. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_ball });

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

describe("the ball that bulges", () => {
  it("draws the ball and both charts, every equation explained, and finds the even Earth too flat", async () => {
    renderWithProviders(<EarthbulgePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_turns })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_core })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(fill(P.status.flatter, { model: "232", measured: "298" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.magnified, { n: "20" }))).toBeInTheDocument();
  });

  it("meets the measured flattening with 19 % in the middle, and is too round with all of it there", async () => {
    renderWithProviders(<EarthbulgePage />);
    await scene();
    press(P.fit);
    expect(await screen.findByText(fill(P.status.same, { model: "298", measured: "298" }))).toBeInTheDocument();
    expect(sliderText(P.core)).toMatch(/^19\.1/);
    setSlider(P.core, "100");
    expect(await screen.findByText(fill(P.status.rounder, { model: "580", measured: "298" }))).toBeInTheDocument();
  });

  it("is true to scale at a short day, and holds no shape below 2.42 hours", async () => {
    renderWithProviders(<EarthbulgePage />);
    await scene();
    type(P.day, "h", "6");
    expect(await screen.findByText(fill(P.status.bulge, { km: "455", percent: "7.0" }))).toBeInTheDocument();
    expect(screen.getByText(X.drawing.true)).toBeInTheDocument();
    type(P.day, "h", "2");
    expect(await screen.findByText(fill(P.status.gone, { day: "2.42" }))).toBeInTheDocument();
    expect(screen.getByText(X.drawing.last)).toBeInTheDocument();
  });

  it("turns Jupiter, which needs more in its middle than the Earth", async () => {
    renderWithProviders(<EarthbulgePage />);
    await scene();
    pick(P.planets.jupiter);
    expect(await screen.findByText(fill(P.status.flatter, { model: "9.3", measured: "15.4" }))).toBeInTheDocument();
    press(P.fit);
    expect(await screen.findByText(fill(P.status.same, { model: "15.4", measured: "15.4" }))).toBeInTheDocument();
    expect(sliderText(P.core)).toMatch(/^41\.1/);
  });

  it("sets a check case up: the day of 2.5 hours, at which an even ball would rather stretch", async () => {
    renderWithProviders(<EarthbulgePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    const bulge = fill(P.status.bulge, { km: "4,095", percent: "50.8" });
    expect(await screen.findByText(`${bulge} ${P.status.stretches}`)).toBeInTheDocument();
  });

  it("previews the turning ball, no controls", async () => {
    renderWithProviders(<EarthbulgePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
