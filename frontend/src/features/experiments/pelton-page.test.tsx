/**
 * The page of the wheel half as fast as its jet against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the wheel at a quarter, half and three quarters of
 * the jet's speed, standing and keeping up; the three buckets; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PeltonPage, PeltonPreview } from "./pelton-page";

const X = E.pelton;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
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

describe("the wheel half as fast as its jet", () => {
  it("draws the wheel, the bucket, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<PeltonPage />);
    await scene();
    for (const name of [X.view_bucket, X.view_chart, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.slow, { caught: "73.7" }));
    expect(status()).toContain(fill(S.water, { v: "98", left: "26.3" }));
    expect(screen.getByText(fill(X.scene.jet, { v: "191" }))).toBeInTheDocument();
  });

  it("gets the most at half the jet's speed, and as much at three quarters as at one", async () => {
    renderWithProviders(<PeltonPage />);
    await scene();
    press(X.play.half);
    expect(sliderText(X.play.speed)).toMatch(/^50\b/);
    expect(status()).toContain(fill(S.best, { caught: "98.3" }));
    expect(status()).toContain(fill(S.water, { v: "25", left: "1.7" }));
    setSlider(X.play.speed, 75);
    expect(status()).toContain(fill(S.fast, { caught: "73.7" }));
  });

  it("gets nothing standing still and nothing as fast as the jet", async () => {
    renderWithProviders(<PeltonPage />);
    await scene();
    setSlider(X.play.speed, 0);
    expect(status()).toContain(fill(S.stands, { kn: "1,930.9" }));
    expect(screen.getByText(X.play.free_none)).toBeInTheDocument();
    setSlider(X.play.speed, 100);
    expect(status()).toContain(S.keeps_up);
  });

  it("gets all of it with the water turned right round, and half with a flat board", async () => {
    renderWithProviders(<PeltonPage />);
    await scene();
    press(X.play.half);
    press(X.play.shape_round);
    expect(status()).toContain(fill(S.best, { caught: "100.0" }));
    expect(status()).toContain(fill(S.water, { v: "0", left: "0.0" }));
    press(X.play.shape_board);
    expect(status()).toContain(fill(S.best, { caught: "50.0" }));
  });

  it("sets up the check at a quarter of the speed", async () => {
    renderWithProviders(<PeltonPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[0]));
    expect(status()).toContain(fill(S.slow, { caught: "75.0" }));
    expect(sliderText(X.play.turn)).toMatch(/^180\b/);
  });

  it("shows only the wheel in the preview", async () => {
    renderWithProviders(<PeltonPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
