/**
 * The hydraulic press's page against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`): the views, every equation explained;
 * pumped to the top; a wider pump; air that stops the car; the check cases'
 * "Set it up"; a stroke drawn as it runs; and the preview.
 *
 * But for the drawn stroke the page is read for a reader who asked for reduced
 * motion, for whom a stroke goes straight to its end.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PressPage, PressPreview } from "./press-page";
import { useTried } from "./tried";

const P = E.press;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const many = (n: string) => fill(P.play.pump_many, { n });
const scene = () => screen.findByRole("img", { name: P.view_scene });
const says = (line: string) => waitFor(() => expect(screen.getByText(line)).toBeInTheDocument());
const start = fill(P.play.status.start, { force: "34", kg: "3.5", lift: "0.17" });

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a finger lifts a car", () => {
  it("draws the pump, the push and both pistons, every equation explained, the car down at first", async () => {
    renderWithProviders(<PressPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    // Four in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(start);
  });

  it("pumps the car up in 1153 strokes and lets it down again", async () => {
    renderWithProviders(<PressPage />);
    await scene();
    click(P.play.pump);
    await says(fill(P.play.status.lifted, { n: "1", height: "0.17 mm", path: "0.1" }));
    click(many("100"));
    await says(fill(P.play.status.lifted, { n: "101", height: "1.8 cm", path: "10.1" }));
    for (let k = 0; k < 11; k += 1) click(many("100"));
    await says(fill(P.play.status.top, { n: "1,153", path: "115.3" }));
    expect(screen.getByRole("button", { name: many("10") })).toBeDisabled();
    click(P.play.let_down);
    await says(start);
  });

  it("lets the car down when a slider moves, and with 10 mL of air it stays there", async () => {
    renderWithProviders(<PressPage />);
    await scene();
    click(many("100"));
    setSlider(P.play.air, "10");
    const stuck = fill(P.play.status.stuck, { force: "34" });
    await says(stuck);
    click(many("100"));
    await says(stuck);
    expect(screen.getAllByText(P.play.never).length).toBeGreaterThan(0);
    setSlider(P.play.air, "0");
    setSlider(P.play.narrow, "2");
    await says(fill(P.play.status.start, { force: "136", kg: "14", lift: "0.69" }));
  });

  it("sets up Pascal's hundredfold and the thousand strokes", async () => {
    renderWithProviders(<PressPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.play.wide)).toMatch(/^10\b/));
    await says(fill(P.play.status.start, { force: "196", kg: "20", lift: "1.00" }));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(P.play.status.lifted, { n: "1,000", height: "17.4 cm", path: "100.0" }));
  });

  it("draws a stroke down and back up, the valve to the lift open, then shut", { timeout: 180_000 }, async () => {
    reduceMotion(false);
    renderWithProviders(<PressPage />);
    const view = await scene();
    const still = view.innerHTML;
    click(P.play.pump);
    await waitFor(() => expect(view.innerHTML).not.toBe(still), { timeout: 60_000 });
    click(P.play.let_down);
    await waitFor(() => expect(view.innerHTML).toBe(still), { timeout: 60_000 });
  });

  it("previews the pump at work, no controls", async () => {
    renderWithProviders(<PressPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
