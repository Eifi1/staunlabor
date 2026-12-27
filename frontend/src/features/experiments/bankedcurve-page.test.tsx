/**
 * The page of the banked curve against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start's car staying; too fast, standing still, the speed that fits and the flat road;
 * a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom nothing moves until he starts it, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BankedcurvePage, BankedcurvePreview } from "./bankedcurve-page";

const X = E.bankedcurve;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const road = () => screen.findByRole("img", { name: X.view_road });

beforeEach(() => {
  mockExperiments();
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

describe("the banked curve", () => {
  it("draws the road, the bend, the chart and the plumb lines, every equation explained, the start's car staying", async () => {
    renderWithProviders(<BankedcurvePage />);
    await road();
    expect(screen.getByRole("img", { name: X.view_bend })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    const start = { neutral: "58.4", needed: "0.01", grip: "0.10" };
    expect(screen.getByText(fill(P.status.faster, start))).toBeInTheDocument();
  });

  it("lets a car that is too fast slip outwards", async () => {
    renderWithProviders(<BankedcurvePage />);
    await road();
    type(P.speed, "km/h", "80");
    expect(await screen.findByText(fill(P.status.slips_out, { edge: "2.1", fastest: "69.3" }))).toBeInTheDocument();
  });

  it("lets a car that stands on the slope slip inwards, and one that is slow stay", async () => {
    renderWithProviders(<BankedcurvePage />);
    await road();
    type(P.speed, "km/h", "0");
    expect(await screen.findByText(fill(P.status.slips_in, { edge: "1.8", slowest: "45.6" }))).toBeInTheDocument();
    type(P.speed, "km/h", "50");
    const slow = { neutral: "58.4", needed: "0.07", grip: "0.10" };
    expect(await screen.findByText(fill(P.status.slower, slow))).toBeInTheDocument();
  });

  it("needs no grip at the speed that fits, set at a press", async () => {
    renderWithProviders(<BankedcurvePage />);
    await road();
    press(P.fit);
    expect(await screen.findByText(fill(P.status.fits))).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: `${P.speed} (km/h)` })).toHaveValue("58.4");
  });

  it("loses the slope's help on a flat road", async () => {
    renderWithProviders(<BankedcurvePage />);
    await road();
    press(P.flat);
    expect(await screen.findByText(fill(P.status.slips_out, { edge: "1.7", fastest: "35.6" }))).toBeInTheDocument();
    type(P.speed, "km/h", "30");
    expect(await screen.findByText(fill(P.status.flat, { needed: "0.07", grip: "0.10" }))).toBeInTheDocument();
  });

  it("sets a check case up: the motorway bend and its tilt", async () => {
    renderWithProviders(<BankedcurvePage />);
    await road();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(fill(P.status.fits))).toBeInTheDocument();
  });

  it("previews the car on the slope, no controls", async () => {
    renderWithProviders(<BankedcurvePreview paused />);
    expect(await road()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
