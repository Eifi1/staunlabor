/**
 * The page of the asteroid that flies apart against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the loose stones lying still at the start, rising
 * and coming back past the barrier, gone for good past the escape; the size without a say in it; 1950 DA; a check case's
 * "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the asteroid stands still until it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RubblepilePage, RubblepilePreview } from "./rubblepile-page";

const X = E.rubblepile;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replaceAll("\u00a0", " ");
const stays = (times: string) => fill(P.status.stay, { times });
const rises = (highest: string, back: string) => fill(P.status.rise, { highest, back });
/** Types a value into a slider's field: on a logarithmic track the slider's own place is no hour and no metre. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the asteroid that flies apart", () => {
  it("draws the heap, the bars and the chart, every equation explained, its stones on the ground", async () => {
    renderWithProviders(<RubblepilePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_pull })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(stays("3.3"))).toBeInTheDocument();
  });

  it("lets the stones rise and come back at two hours, and loses them at an hour and a half", async () => {
    renderWithProviders(<RubblepilePage />);
    await scene();
    type(P.period, "h", "2");
    expect(await screen.findByText(rises("1.53", "3.1"))).toBeInTheDocument();
    type(P.period, "h", "1.5");
    expect(await screen.findByText(P.status.gone)).toBeInTheDocument();
  });

  it("says the same of a heap ten times as large, and another thing of a denser one", async () => {
    renderWithProviders(<RubblepilePage />);
    await scene();
    type(P.period, "h", "2");
    type(P.diameter, "m", "10000");
    expect(await screen.findByText(rises("1.53", "3.1"))).toBeInTheDocument();
    setSlider(P.density, "4000");
    expect(await screen.findByText(stays("1.5"))).toBeInTheDocument();
  });

  it("sets up 1950 DA, too fast for its density", async () => {
    renderWithProviders(<RubblepilePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("button", { name: "1950 DA" })));
    expect(await screen.findByText(rises("2.47", "5.8"))).toBeInTheDocument();
    expect(sliderText(P.density)).toMatch(/^1,?700\b/);
  });

  it("sets a check case up: a turn of an hour and a half", async () => {
    renderWithProviders(<RubblepilePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await screen.findByText(P.status.gone)).toBeInTheDocument();
  });

  it("previews the stones in flight, no controls", async () => {
    renderWithProviders(<RubblepilePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
