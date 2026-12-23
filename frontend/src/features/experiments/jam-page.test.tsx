/**
 * The page on the jam out of nothing against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the three drawings, every equation
 * explained; the start, twenty cars all moving; the run to the first car that
 * stands; the ring without dawdling, where a single stop fades or runs on for ever;
 * the status lines at the sliders' ends; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until
 * Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { JamPage, JamPreview } from "./jam-page";
import { advance, begin, ROWS, standingOf } from "./jam-run";

const X = E.jam;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const standing = (n: number, cars: number) => fill(X.scene.standing, { n: String(n), cars: String(cars) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const ring = () => screen.findByRole("img", { name: X.view_ring });
/** A figure's tile, by its label: everything it says. */
const tile = (label: string) => screen.getByText(label).closest(".\\@container")?.textContent ?? "";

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

describe("the jam out of nothing", () => {
  it("draws the ring, the picture of place and time and the trick, every equation explained, all cars moving", async () => {
    renderWithProviders(<JamPage />);
    await ring();
    for (const name of [X.view_time, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(sliderText(X.play.cars)).toMatch(/^20\b/);
    expect(sliderText(X.play.dawdle)).toMatch(/^30\b/);
    expect(screen.getByText(standing(0, 20))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.speed, { speed: "135" }))).toBeInTheDocument();
    expect(screen.getByText(said("jam", { standing: "3.9", cars: "20", calm: "135" }))).toBeInTheDocument();
    expect(tile(X.play.first_tile)).toContain(X.play.none_yet);
    expect(tile(X.play.speed_tile)).toContain("73");
    expect(tile(X.play.back_tile)).toContain("18.9");
    // No jam yet, so no line for how fast one runs back.
    expect(screen.queryByText(X.chart.backwards)).not.toBeInTheDocument();
  });

  it("keeps the last hundred seconds, and the second in which a car first stood", () => {
    const road = { cars: 20, dawdle: 0.3, top: 5 };
    const early = advance(begin(road, 1992), road, 18);
    expect([early.first, early.past.length]).toEqual([null, 19]);
    const late = advance(early, road, 132);
    expect([late.first, late.past.length, late.now.second]).toEqual([19, ROWS, 150]);
    expect(late.past[ROWS - 1]).toBe(late.now);
    // The marked car's stop is spent in the next second.
    const stopped = advance(begin({ ...road, dawdle: 0 }, 1992, true), { ...road, dawdle: 0 }, 1);
    expect([stopped.now.speeds[0], standingOf(stopped.now), stopped.brakes]).toEqual([0, 1, false]);
  });

  it("says what the road comes to at the ends of the sliders", async () => {
    renderWithProviders(<JamPage />);
    await ring();
    setSlider(X.play.dawdle, 0);
    await waitFor(() => expect(screen.getByText(said("calm", { speed: "135" }))).toBeInTheDocument());
    expect(screen.getByRole("button", { name: X.play.another })).toBeDisabled();
    // One curve in the trick, that without dawdling.
    await waitFor(() => expect(screen.queryByText(fill(X.trick.dawdling, { dawdle: "30" }))).not.toBeInTheDocument());
    setSlider(X.play.cars, 60);
    await waitFor(() => expect(screen.getByText(said("tight", { speed: "27", top: "135" }))).toBeInTheDocument());
    setSlider(X.play.top, 27);
    await waitFor(() => expect(screen.getByText(said("calm", { speed: "27" }))).toBeInTheDocument());
    setSlider(X.play.top, 135);
    setSlider(X.play.dawdle, 50);
    setSlider(X.play.cars, 5);
    await waitFor(() => expect(screen.getByText(said("fluid", { speed: "121" }))).toBeInTheDocument());
    expect(screen.getByText(standing(0, 5))).toBeInTheDocument();
  });

  it("runs until a car stands, and from the start again", async () => {
    renderWithProviders(<JamPage />);
    await ring();
    // Sixty cars have a single free cell each: somebody stands in the first second.
    setSlider(X.play.cars, 60);
    press("Start");
    await waitFor(() => expect(tile(X.play.first_tile)).toMatch(/1\s*s/), { timeout: 60_000 });
    expect(screen.getByText(X.chart.backwards)).toBeInTheDocument();
    press("Pause");
    press("Start again");
    await waitFor(() => expect(tile(X.play.first_tile)).toContain(X.play.none_yet));
  }, 180_000);

  it("lets the outlined car stop once, though nobody dawdles", async () => {
    renderWithProviders(<JamPage />);
    await ring();
    setSlider(X.play.dawdle, 0);
    setSlider(X.play.cars, 24);
    press(X.play.brake);
    await waitFor(() => expect(screen.getByText(standing(1, 24))).toBeInTheDocument(), { timeout: 60_000 });
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  }, 180_000);

  it("sets up the check cases: the crowded road, and the one exact number", async () => {
    renderWithProviders(<JamPage />);
    await ring();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(tile(X.play.flow_tile)).toContain("2,400"));
    expect(sliderText(X.play.cars)).toMatch(/^40\b/);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.top)).toMatch(/^27\b/));
    expect(sliderText(X.play.dawdle)).toMatch(/^50\b/);
    expect(tile(X.play.flow_tile)).toContain("532");
  });

  it("previews the ring with a jam on it, no controls", async () => {
    renderWithProviders(<JamPreview paused />);
    expect(await ring()).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.clock, { clock: "1:00" }))).toBeInTheDocument();
    expect(screen.queryByText(standing(0, 20))).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
