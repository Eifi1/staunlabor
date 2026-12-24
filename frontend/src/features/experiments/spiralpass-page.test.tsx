/**
 * The page of the ball that does not tumble against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the throw with a spin, without one, without
 * air; a spin too small; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the throw stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpiralpassPage, SpiralpassPreview } from "./spiralpass-page";

const X = E.spiralpass;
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

describe("the ball that does not tumble", () => {
  it("draws the throw, the nose, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<SpiralpassPage />);
    await scene();
    for (const name of [X.view_nose, X.view_chart, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.ahead, { deg: "13", m: "50.5" }));
    expect(screen.getByText(fill(X.scene.still, { m: "42.8" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.chart.needed, { n: "437" }))).toBeInTheDocument();
  });

  it("tumbles without a spin, and with it flies nose first again", async () => {
    renderWithProviders(<SpiralpassPage />);
    await scene();
    press(X.play.no_spin);
    expect(status()).toContain(fill(S.tumbles, { deg: "180", m: "42.8" }));
    expect(screen.queryByText(fill(X.scene.still, { m: "42.8" }))).toBeNull();
    press(X.play.with_spin);
    expect(status()).toContain(fill(S.ahead, { deg: "13", m: "50.5" }));
  });

  it("strays, but does not tumble, with more spin than it can use", async () => {
    renderWithProviders(<SpiralpassPage />);
    await scene();
    setSlider(X.play.spin, 1000);
    expect(status()).toContain(fill(S.strays, { deg: "37", m: "49.4" }));
  });

  it("sets up the check without air, where the nose keeps its direction", async () => {
    renderWithProviders(<SpiralpassPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(status()).toContain(fill(S.airless, { landing: "60", m: "66.3" }));
    expect(screen.queryByText(fill(X.scene.airless, { m: "66.3" }))).toBeNull();
  });

  it("shows only the throw in the preview", async () => {
    renderWithProviders(<SpiralpassPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
