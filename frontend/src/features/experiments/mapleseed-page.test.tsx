/**
 * The maple seed's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; both seeds landed; the moments the time slider shows, from the start to the flat
 * one's landing; a tree too low; the printed seed; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the fall stands complete.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MapleseedPage, MapleseedPreview } from "./mapleseed-page";

const X = E.mapleseed;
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

describe("one wing, no engine", () => {
  it("draws the fall, the wing, the start and the trick, every equation explained", async () => {
    renderWithProviders(<MapleseedPage />);
    await scene();
    for (const name of [X.view_wing, X.view_start, X.view_trick])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.landed, { t: "16.8", m: "44", u: "11.1", w: "29" }));
  });

  it("falls, gets turning, sinks steadily and is still up when the flat one lies on the ground", async () => {
    renderWithProviders(<MapleseedPage />);
    await scene();
    setSlider(X.play.time, 0.3);
    expect(status()).toContain(fill(S.starting, { t: "0.3", v: "1.66", n: "9.0" }));
    setSlider(X.play.time, 5);
    expect(status()).toContain(fill(S.steady, { v: "1.07", n: "10.5" }));
    setSlider(X.play.time, 12);
    expect(status()).toContain(S.flat_down.split("{{")[0]);
  });

  it("says so when the tree is too low for the turning", async () => {
    renderWithProviders(<MapleseedPage />);
    await scene();
    setSlider(X.play.height, 2);
    setSlider(X.play.mass, 250);
    setSlider(X.play.area, 2);
    expect(status()).toContain(S.too_low.split(":")[0]);
  });

  it("sets the printed seed and the Norway maple", async () => {
    renderWithProviders(<MapleseedPage />);
    await scene();
    press(X.play.printed);
    expect(sliderText(X.play.mass)).toContain("184");
    expect(screen.getAllByText("1.32").length).toBeGreaterThan(0);
    press(X.play.natural);
    expect(sliderText(X.play.mass)).toContain("102");
  });

  it("sets up the check with the printed seed", async () => {
    renderWithProviders(<MapleseedPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(sliderText(X.play.mass)).toContain("184");
  });

  it("shows only the fall in the preview", async () => {
    renderWithProviders(<MapleseedPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
