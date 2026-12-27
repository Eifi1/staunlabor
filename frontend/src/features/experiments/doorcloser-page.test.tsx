/**
 * The door that shuts gently, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; every sentence of the status with a setting that gives it; the run, which ends with the door shut and begins anew; the
 * check cases' "Set it up"; the preview.
 *
 * The door waits until it is let go, with reduced motion or without; the one run watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DoorcloserPage, DoorcloserPreview } from "./doorcloser-page";

const X = E.doorcloser;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const door = () => screen.findByRole("img", { name: X.view_door });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the door that shuts gently", () => {
  it("opens with a door that will slam, both drawings and every equation explained", async () => {
    renderWithProviders(<DoorcloserPage />);
    expect(plain((await door()).textContent)).toContain("90°");
    for (const name of [X.view_curve, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.frame.slam, { hit: "2.1", speed: "82" });
  });

  it("taps, hardly touches, fits and creeps as the brake grows", async () => {
    renderWithProviders(<DoorcloserPage />);
    await door();
    slide(P.oil, 25.1);
    says(P.status.frame.tap, { shut: "5.9", hit: "7.2", speed: "0.5" });
    slide(P.oil, 26.5);
    says(P.status.frame.barely, { shut: "6.7" });
    slide(P.oil, 27.9);
    says(P.status.frame.fits, { shut: "7.6" });
    slide(P.oil, 100);
    says(P.status.frame.slow, { shut: "36.9", critical: "7.6" });
  });

  it("lets a swing door go past the middle, for ever without a brake", async () => {
    renderWithProviders(<DoorcloserPage />);
    await door();
    pick(P.kinds.swing);
    says(P.status.swing.over, { over: "45", shut: "23.4" });
    slide(P.oil, 0);
    says(P.status.swing.endless);
    slide(P.oil, 26.5);
    says(P.status.swing.barely, { shut: "6.7" });
    slide(P.oil, 27.9);
    says(P.status.swing.fits, { shut: "7.6" });
    slide(P.oil, 100);
    says(P.status.swing.slow, { shut: "36.9", critical: "7.6" });
  });

  it("finds the fitting brake for a heavier door at a button's press", async () => {
    renderWithProviders(<DoorcloserPage />);
    await door();
    slide(P.mass, 120);
    press(P.fit);
    expect(sliderText(P.oil)).toMatch(/^39\.4\b/);
    says(P.status.frame.fits, { shut: "10.7" });
    // The button lets the door go as well.
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("shuts when let go, and stands open again for another brake", async () => {
    renderWithProviders(<DoorcloserPage />);
    const view = await door();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    pick(E.play.speeds["10"]);
    press(PLAY.start);
    // Nine and a half seconds ten times as fast; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 120; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toMatch(/^0°/);
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    slide(P.oil, 40);
    expect(plain(view.textContent)).toMatch(/^90°/);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<DoorcloserPage />);
    await door();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(P.status.swing.over, { over: "15", shut: "10.1" });
    expect(screen.getByRole("radio", { name: P.kinds.swing })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    says(P.status.frame.slow, { shut: "36.9", critical: "7.6" });
  });

  it("previews the door, no controls", async () => {
    renderWithProviders(<DoorcloserPreview paused />);
    expect(await door()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
