/**
 * The page of the reactor in the ore against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the pulse and the pause as the minute moves;
 * today, too little and too much water; the air without oxygen; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the clock waits for the slider.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OkloPage, OkloPreview } from "./oklo-page";

const O = E.oklo;
const P = O.play;
/** A sentence with its figures. */
const said = (text: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((s, [key, value]) => s.replace(`{{${key}}}`, value), text);
const RUNNING = said(P.status.running, { k: "117.3", least: "0.77" });
const scene = () => screen.findByRole("img", { name: O.view.seam });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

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

describe("the reactor nobody built", () => {
  it("draws the seam, the neutrons' ends and both curves, every equation explained, and starts running", async () => {
    renderWithProviders(<OkloPage />);
    await scene();
    for (const name of [O.bar.view, O.chart.view, O.shares.view]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(RUNNING)).toBeInTheDocument();
    expect(screen.getByText(said(O.view.follow, { n: "117" }))).toBeInTheDocument();
    expect(screen.getByText(said(O.view.clock, { h: "0", min: "15" }))).toBeInTheDocument();
  });

  it("rests once the water has boiled away", async () => {
    renderWithProviders(<OkloPage />);
    await scene();
    setSlider(P.minute, "105");
    expect(await screen.findByText(said(P.status.resting, { least: "0.77" }))).toBeInTheDocument();
    expect(screen.getByText(said(O.view.follow, { n: "0" }))).toBeInTheDocument();
  });

  it("does not run today, whatever the water, and runs again two billion years ago", async () => {
    renderWithProviders(<OkloPage />);
    await scene();
    press(P.today);
    expect(await screen.findByText(said(P.status.never, { most: "69.2", latest: "930" }))).toBeInTheDocument();
    expect(screen.getByText(O.view.still)).toBeInTheDocument();
    press(P.then);
    expect(await screen.findByText(RUNNING)).toBeInTheDocument();
  });

  it("stands still with too little water and with too much", async () => {
    renderWithProviders(<OkloPage />);
    await scene();
    setSlider(P.water, "0.5");
    expect(await screen.findByText(said(P.status.dry, { k: "86.0", least: "0.78" }))).toBeInTheDocument();
    setSlider(P.water, "10");
    setSlider(P.poison, "0");
    setSlider(P.age, "800");
    const drowned = said(P.status.drowned, { k: "93.2", best: "3.1", most: "109.1" });
    expect(await screen.findByText(drowned)).toBeInTheDocument();
  });

  it("says that the earliest air had no oxygen to make rich ore", async () => {
    renderWithProviders(<OkloPage />);
    await scene();
    setSlider(P.age, "3000");
    expect(await screen.findByText(new RegExp(P.status.early))).toBeInTheDocument();
  });

  it("sets up the check of the last possible time", async () => {
    renderWithProviders(<OkloPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(said(P.status.never, { most: "99.0", latest: "930" }))).toBeInTheDocument();
    expect(sliderText(P.age)).toMatch(/^900/);
  });

  it("previews the seam, no controls", async () => {
    renderWithProviders(<OkloPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
