/**
 * The page of the parachute jump against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the landed jumper, the moments the time slider shows, the canopy opened at
 * once and too low; the jump from 39 km; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the jump stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ParachutePage, ParachutePreview } from "./parachute-page";

const X = E.parachute;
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

describe("falling twice, braking twice", () => {
  it("draws the jump, the two charts and the trick, every equation explained", async () => {
    renderWithProviders(<ParachutePage />);
    await scene();
    for (const name of [X.view_speed, X.view_load, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.landed, { v: "21", peak: "4.3" }));
    expect(screen.getByText(fill(X.trick.with, { v: "22" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.trick.without, { v: "185" }))).toBeInTheDocument();
  });

  it("gets faster, falls steadily, is pulled hard and hangs steadily again", async () => {
    renderWithProviders(<ParachutePage />);
    await scene();
    setSlider(X.play.time, 5);
    expect(status()).toContain(fill(S.faster, { v: "145", load: "0.5" }));
    setSlider(X.play.time, 40);
    expect(status()).toContain(fill(S.steady, { v: "196" }));
    setSlider(X.play.time, 59);
    expect(status()).toContain(S.opening.split(":")[0]);
    setSlider(X.play.time, 100);
    expect(status()).toContain(fill(S.canopy_steady, { v: "22" }));
  });

  it("pulls with 73 times the weight when the canopy opens at once", async () => {
    renderWithProviders(<ParachutePage />);
    await scene();
    setSlider(X.play.inflate, 0);
    expect(status()).toContain(fill(S.landed, { v: "21", peak: "72.9" }));
  });

  it("falls faster than sound from 39 km, and the chart shows the speed of sound only there", async () => {
    renderWithProviders(<ParachutePage />);
    await scene();
    expect(screen.queryByText(X.chart.sound)).toBeNull();
    press(X.play.stratos);
    expect(screen.getByText(X.chart.sound)).toBeInTheDocument();
    expect(screen.getByText("1.26")).toBeInTheDocument();
    press(X.play.sport);
    expect(screen.queryByText(X.chart.sound)).toBeNull();
  });

  it("says so when a small canopy opens too low", async () => {
    renderWithProviders(<ParachutePage />);
    await scene();
    setSlider(X.play.mass, 150);
    setSlider(X.play.area, 0.3);
    setSlider(X.play.canopy, 5);
    setSlider(X.play.opening, 300);
    setSlider(X.play.inflate, 6);
    expect(status()).toContain(S.too_low.split(":")[0]);
  });

  it("sets up the check with the canopy open at once", async () => {
    renderWithProviders(<ParachutePage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(status()).toContain("72.9");
  });

  it("shows only the jump in the preview", async () => {
    renderWithProviders(<ParachutePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
