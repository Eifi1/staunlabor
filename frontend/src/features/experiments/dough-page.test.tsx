/**
 * Bread dough rising, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained;
 * every sentence of the status with a setting that gives it; the run, which ends after four hours and begins anew; the check cases'
 * "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DoughPage, DoughPreview } from "./dough-page";

const X = E.dough;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const jar = () => screen.findByRole("img", { name: X.view_dough });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("bread dough rises", () => {
  it("opens with fresh dough, the drawings and every equation explained", async () => {
    renderWithProviders(<DoughPage />);
    expect(plain((await jar()).textContent)).toContain("372 µm");
    for (const name of [X.view_rise, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(P.status.dissolving, { from: "11" });
  });

  it("rises, tears and leaks as the hours go by", async () => {
    renderWithProviders(<DoughPage />);
    const view = await jar();
    slide(P.hours, 1);
    says(P.status.rising, { rise: "2.3", thin: "53" });
    slide(P.hours, 1.85);
    says(P.status.torn, { rise: "3.6" });
    expect(plain(view.textContent)).toContain(X.chart.torn);
    slide(P.hours, 4);
    says(P.status.leaking, { rise: "3.6", lost: "2.4" });
  });

  it("tears early without stiffening, and later with more of it", async () => {
    renderWithProviders(<DoughPage />);
    await jar();
    slide(P.hours, 4);
    slide(P.stiffening, 0);
    says(P.status.leaking, { rise: "1.2", lost: "4.1" });
    slide(P.stiffening, 1.8);
    says(P.status.leaking, { rise: "4.2", lost: "2.0" });
    slide(P.stiffening, 1.6);
    slide(P.thinner, 3);
    says(P.status.leaking, { rise: "2.3", lost: "3.4" });
  });

  it("kneads a new dough at a button's press and lets it rise", async () => {
    renderWithProviders(<DoughPage />);
    await jar();
    slide(P.hours, 3);
    press(P.hereward);
    expect(sliderText(P.stiffening)).toMatch(/^1\.8\b/);
    expect(sliderText(P.hours)).toMatch(/^0\.0/);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("ends the run after four hours and begins anew", async () => {
    renderWithProviders(<DoughPage />);
    await jar();
    slide(P.hours, 3.95);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.run);
    // A fifth of a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 30; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(sliderText(P.hours)).toMatch(/^4\.00/);
    press(PLAY.start);
    expect(sliderText(P.hours)).toMatch(/^0\.0/);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<DoughPage />);
    await jar();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    says(P.status.rising, { rise: "4.0", thin: "32" });
    act(() => fireEvent.click(buttons[4]));
    says(P.status.dissolving, { from: "11" });
  });

  it("previews the dough, no controls", async () => {
    renderWithProviders(<DoughPreview paused />);
    expect(await jar()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
