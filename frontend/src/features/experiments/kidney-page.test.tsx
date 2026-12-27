/**
 * How a kidney cleans the blood, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; every sentence of the status with a setting that gives it; the clock, set by hand and running to its end; the check cases'
 * "Set it up"; the preview.
 *
 * The two weeks wait until they are started, with reduced motion or without; the one run watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KidneyPage, KidneyPreview } from "./kidney-page";

const X = E.kidney;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const body = () => screen.findByRole("img", { name: X.view_filter });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
const shows = (view: HTMLElement, line: string, amount: string) =>
  expect(plain(view.textContent)).toContain(plain(fill(line, { amount })));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("how a kidney cleans the blood", () => {
  it("opens on two kidneys, with the drawings and every equation explained", async () => {
    renderWithProviders(<KidneyPage />);
    const view = await body();
    shows(view, X.flow.filtered, "180");
    shows(view, X.flow.back, "179");
    shows(view, X.flow.urea, "25");
    shows(view, X.flow.total, "0");
    for (const name of [X.view_course, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.still, { high: "4.9" });
    expect(plain(view.textContent)).not.toContain(X.flow.dialyser);
  });

  it("says what one kidney, none and a dialysis do", async () => {
    renderWithProviders(<KidneyPage />);
    await body();
    press(P.one);
    expect(sliderText(P.gfr)).toMatch(/^87\.5\b/);
    says(P.status.drift, { start: "4.9", high: "7.0", end: "7.0" });
    press(P.none);
    says(P.status.climb, { rise: "9.9", end: "143.8" });
    press(P.dialysis);
    says(P.status.swing, { low: "9.1", high: "37.2" });
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("shows the dialyser running in the morning and at rest at night", async () => {
    renderWithProviders(<KidneyPage />);
    const view = await body();
    slide(P.gfr, 0);
    slide(P.sessions, 3);
    slide(P.clock, 0.4);
    expect(plain(view.textContent)).toContain(X.flow.on);
    slide(P.clock, 1);
    expect(plain(view.textContent)).toContain(X.flow.off);
    expect(plain(view.textContent)).toContain("1 d 0 h");
  });

  it("counts the litres to the end of the two weeks and stops there", async () => {
    renderWithProviders(<KidneyPage />);
    const view = await body();
    slide(P.clock, 13.9);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.run);
    // A tenth of a day at half a day a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 30; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toContain("14 d 0 h");
    shows(view, X.flow.total, "2,520");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<KidneyPage />);
    const view = await body();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    shows(view, X.flow.total, "180");
    act(() => fireEvent.click(buttons[4]));
    shows(view, X.flow.level, "34.7");
    act(() => fireEvent.click(buttons[5]));
    says(P.status.swing, { low: "9.1", high: "37.2" });
  });

  it("previews the filtering, no controls", async () => {
    renderWithProviders(<KidneyPreview paused />);
    expect(await body()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
