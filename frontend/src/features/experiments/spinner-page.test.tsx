/**
 * The spinner's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the start; twice the flick against twice the weights; the air taken away,
 * and the measured points that come and go with it; the hand turned over; the check cases' "Set it up"; and the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so the spinner stands at its start and the hand stops half-way.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpinnerPage, SpinnerPreview } from "./spinner-page";

const X = E.spinner;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const seconds = (n: string) => `${n} ${X.units.seconds}`;
const starts = (rpm: string, left: string) => fill(S.runs, { time: seconds("0"), rpm, left: seconds(left) });
/** The measured points: the chart's circles without a fill. */
const points = () => screen.getByRole("img", { name: X.view_chart }).querySelectorAll('circle[fill="none"]');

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

describe("the spinner in the hand", () => {
  it("draws the spinner, its run and the three runs, every equation explained", async () => {
    renderWithProviders(<SpinnerPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(starts("1,050", "99"));
    expect(points()).toHaveLength(9);
    for (const [line, time] of [
      [X.trick.start, "99"],
      [X.trick.fast, "111"],
      [X.trick.heavy, "182"],
    ])
      expect(screen.getByText(fill(line, { time: seconds(time) }))).toBeInTheDocument();
  });

  it("runs a little longer with twice the flick and much longer with twice the weights", async () => {
    renderWithProviders(<SpinnerPage />);
    await scene();
    setSlider(X.play.start_rpm, 2100);
    expect(status()).toContain(starts("2,100", "111"));
    expect(points()).toHaveLength(0);
    setSlider(X.play.start_rpm, 1050);
    setSlider(X.play.weight_g, 24);
    expect(status()).toContain(starts("1,050", "182"));
  });

  it("runs longer in thin air, beside the measured points, and longest without any", async () => {
    renderWithProviders(<SpinnerPage />);
    await scene();
    pick(X.play.air_thin);
    expect(status()).toContain(starts("1,050", "129"));
    expect(points()).toHaveLength(13);
    pick(X.play.air_none);
    expect(status()).toContain(starts("1,050", "140"));
    expect(points()).toHaveLength(0);
  });

  it("pushes the fingers while the hand turns over, and no more once it has turned", async () => {
    renderWithProviders(<SpinnerPage />);
    await scene();
    press(X.play.turn_over);
    expect(status()).toContain(fill(S.push, { g: "128" }));
    expect(screen.getByText(fill(X.scene.push, { g: "128" }))).toBeInTheDocument();
    press(X.play.turn_over);
    expect(status()).toContain(starts("1,050", "99"));
    expect(screen.queryByText(fill(X.scene.push, { g: "128" }))).toBeNull();
  });

  it("sets up the check without air", async () => {
    renderWithProviders(<SpinnerPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[5]));
    expect(status()).toContain(starts("1,050", "140"));
  });

  it("shows only the spinner in the preview", async () => {
    renderWithProviders(<SpinnerPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
