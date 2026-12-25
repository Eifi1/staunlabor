/**
 * The page of the disc that does not tip over against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the throw with a spin and without one, nose
 * down and reared up; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the throw stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FrisbeePage, FrisbeePreview } from "./frisbee-page";

const X = E.frisbee;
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

describe("the disc that does not tip over", () => {
  it("draws the throw, both ways from above, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<FrisbeePage />);
    await scene();
    for (const name of [X.view_above, X.view_chart, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.spun, { deg: "11", m: "25.6" }));
    expect(screen.getByText(fill(X.scene.still, { m: "15.3" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.stone, { m: "8.7" }))).toBeInTheDocument();
  });

  it("puts its nose down without a spin, and with it keeps its stand again", async () => {
    renderWithProviders(<FrisbeePage />);
    await scene();
    press(X.play.no_spin);
    expect(status()).toContain(fill(S.under, { deg: "30", m: "15.3" }));
    expect(screen.queryByText(fill(X.scene.still, { m: "15.3" }))).toBeNull();
    press(X.play.with_spin);
    expect(status()).toContain(fill(S.spun, { deg: "11", m: "25.6" }));
  });

  it("rears up without a spin when the nose stands too high", async () => {
    renderWithProviders(<FrisbeePage />);
    await scene();
    press(X.play.no_spin);
    setSlider(X.play.nose, 15);
    expect(status()).toContain(fill(S.over, { deg: "78", m: "17.4" }));
    // Slower, at 11 m/s, it rears up past upside down, where its pitch jumps from 180° to −180°.
    setSlider(X.play.speed, 39.6);
    expect(status()).toContain(fill(S.over, { deg: "177", m: "8.2" }));
  });

  it("sets up the check without a spin", async () => {
    renderWithProviders(<FrisbeePage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(status()).toContain(fill(S.under, { deg: "30", m: "15.3" }));
  });

  it("shows only the throw in the preview", async () => {
    renderWithProviders(<FrisbeePreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
