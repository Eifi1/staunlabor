/**
 * Three knobs hold the speed, the page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; every sentence of the status with a setting that gives it; the run, which ends after its minute and begins anew; the
 * check cases' "Set it up"; the preview.
 *
 * The car waits until it is let drive, with reduced motion or without; the one run watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AutopilotPage, AutopilotPreview } from "./autopilot-page";

const X = E.autopilot;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const road = () => screen.findByRole("img", { name: X.view_road });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
const knobs = (p: number, i: number, d: number) => {
  slide(P.knob_p, p);
  slide(P.knob_i, i);
  slide(P.knob_d, d);
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("three knobs hold the speed", () => {
  it("opens on the level with P alone, every drawing there and every equation explained", async () => {
    renderWithProviders(<AutopilotPage />);
    expect(plain((await road()).textContent)).toMatch(/^72\.0 km\/h/);
    for (const name of [X.view_run, X.view_parts, X.view_trick])
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.short, { end: "9.3" });
  });

  it("says what each button's setting does", async () => {
    renderWithProviders(<AutopilotPage />);
    await road();
    press(P.two);
    says(P.status.clean, { below: "3.7", back: "7.1" });
    // The button lets the car drive as well.
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    press(P.eager);
    says(P.status.swings, { low: "61.7", high: "81.3" });
    press(P.three);
    says(P.status.clean, { below: "2.5", back: "5.6" });
    press(P.steep);
    says(P.status.over, { below: "5.9", above: "4.7", back: "51.7" });
    pick(P.capped_back);
    says(P.status.clean, { below: "5.9", back: "24.4" });
    press(P.timid);
    says(P.status.short, { end: "9.3" });
    expect(screen.getByRole("radio", { name: P.capped_on })).toBeChecked();
  });

  it("has a sentence for a car that is let go of, one that is late, one past the mark and one well held", async () => {
    renderWithProviders(<AutopilotPage />);
    await road();
    knobs(0, 0, 0);
    says(P.status.out, { out: "14" });
    knobs(20, 0.5, 0);
    says(P.status.late_slow, { end: "2.5" });
    knobs(150, 50, 200);
    says(P.status.held);
    slide(P.slope, 6);
    knobs(2, 30, 50);
    says(P.status.late_fast, { end: "4.4" });
    // Too slow and too fast in the second half-minute, but only once each: no swinging.
    knobs(30, 10, 0);
    says(P.status.late_fast, { end: "5.4" });
  });

  it("drives for a minute, stops, and stands on the level again for another setting", async () => {
    renderWithProviders(<AutopilotPage />);
    const view = await road();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    // Without a controller the run is short: 19 s, five times as fast; a frame at a time, as each goes on from the one before.
    slide(P.knob_p, 0);
    press(PLAY.start);
    for (let frame = 0; frame < 300; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toMatch(/^40\.0 km\/h/);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    slide(P.knob_p, 50);
    expect(plain(view.textContent)).toMatch(/^72\.0 km\/h/);
  }, 60_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<AutopilotPage />);
    await road();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(P.status.over, { below: "4.1", above: "1.6", back: "29.0" });
    expect(sliderText(P.lag)).toMatch(/^0\.1\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.knob_i)).toMatch(/^50\.0\b/);
    expect(sliderText(P.slope)).toMatch(/^4\.0\b/);
  });

  it("previews the car on its road, no controls", async () => {
    renderWithProviders(<AutopilotPreview paused />);
    expect(await road()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
