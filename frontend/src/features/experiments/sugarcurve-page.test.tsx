/**
 * Sugar after a meal, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * every sentence of the status with a setting that gives it; the clock, set by hand and running to its end; the check cases' "Set it
 * up"; the preview.
 *
 * The meal waits until it is started, with reduced motion or without; the one run watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SugarcurvePage, SugarcurvePreview } from "./sugarcurve-page";

const X = E.sugarcurve;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const body = () => screen.findByRole("img", { name: X.view_body });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("sugar after a meal", () => {
  it("opens before the drink, with the drawings and every equation explained", async () => {
    renderWithProviders(<SugarcurvePage />);
    const text = plain((await body()).textContent);
    expect(text).toContain("0 h 0 min");
    expect(text).toContain("5.0 mmol/L");
    expect(text).toContain("75 g");
    for (const name of [X.view_course, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(P.status.back, { at: "37", peak: "7.7", back: "113", fasting: "5.0" });
  });

  it("says what a held, a weak, a fast and a tiny meal do", async () => {
    renderWithProviders(<SugarcurvePage />);
    await body();
    slide(P.answer, 0);
    says(P.status.held, { peak: "20.8", last: "12.5" });
    slide(P.answer, 5);
    says(P.status.late, { peak: "17.2", last: "6.8" });
    slide(P.answer, 100);
    slide(P.half, 40);
    says(P.status.low, { at: "33", peak: "8.7", low: "4.8", fasting: "5.0", back: "92" });
    slide(P.half, 180);
    slide(P.sugar, 10);
    says(P.status.near, { peak: "5.1", fasting: "5.0" });
  });

  it("shows the blood at the time set by hand", async () => {
    renderWithProviders(<SugarcurvePage />);
    const view = await body();
    slide(P.clock, 120);
    const text = plain(view.textContent);
    expect(text).toContain("2 h 0 min");
    expect(text).toContain("5.4 mmol/L");
    expect(text).toContain("31 mU/L");
  });

  it("starts the slow meal at a button's press", async () => {
    renderWithProviders(<SugarcurvePage />);
    await body();
    press(P.slow);
    expect(sliderText(P.half)).toMatch(/^120\b/);
    says(P.status.back, { at: "49", peak: "6.2", back: "175", fasting: "5.0" });
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("stops after six hours", async () => {
    renderWithProviders(<SugarcurvePage />);
    const view = await body();
    slide(P.clock, 358);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.run);
    // Two minutes at 15 a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 20; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toContain("6 h 0 min");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SugarcurvePage />);
    const view = await body();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(plain(view.textContent)).toContain("7.5 mmol/L");
    act(() => fireEvent.click(buttons[5]));
    expect(plain(view.textContent)).toContain("20.8 mmol/L");
    says(P.status.held, { peak: "20.8", last: "12.5" });
  });

  it("previews the blood, no controls", async () => {
    renderWithProviders(<SugarcurvePreview paused />);
    expect(await body()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
