/**
 * The page of the egg in the sheet against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's catch in the sheet; the wall that
 * breaks the egg at the same speed; the hands with half the sheet's force; the shortest way and a hair less; a gentle
 * touch even the wall forgives; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a throw stands at its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EggcatchPage, EggcatchPreview } from "./eggcatch-page";

const X = E.eggcatch;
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
const whole = (force: string, limit = "45.2") => fill(S.whole, { force, limit });
const broken = (force: string, limit = "45.2") => fill(S.broken, { force, limit });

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

describe("the egg in the sheet", () => {
  it("draws the throw, the chart and the trick, every equation explained, the egg whole in the sheet", async () => {
    renderWithProviders(<EggcatchPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(whole("14.7"));
    expect(screen.getByText(fill(X.scene.way, { n: "40.0" }))).toBeInTheDocument();
    for (const [line, cm, n] of [
      [X.trick.short, "14", "42.1"],
      [X.trick.sheet, "40", "14.7"],
      [X.trick.hands, "40", "7.4"],
    ])
      expect(screen.getByText(fill(line, { cm, n }))).toBeInTheDocument();
  });

  it("breaks the egg on the wall at the same speed and halves the sheet's force in the hands", async () => {
    renderWithProviders(<EggcatchPage />);
    await scene();
    pick(X.play.wall);
    expect(status()).toContain(broken("1,119"));
    expect(screen.getByRole("button", { name: X.play.enough })).toBeDisabled();
    pick(X.play.hands);
    expect(status()).toContain(whole("7.4"));
  });

  it("sets the shortest way that keeps the egg whole; a millimetre less breaks it", async () => {
    renderWithProviders(<EggcatchPage />);
    await scene();
    press(X.play.enough);
    expect(sliderText(X.play.give)).toMatch(/^13\.1\b/);
    expect(status()).toContain(whole("45.0"));
    setSlider(X.play.give, 13);
    expect(status()).toContain(broken("45.3"));
    pick(X.play.hands);
    press(X.play.enough);
    expect(sliderText(X.play.give)).toMatch(/^6\.6\b/);
  });

  it("breaks an egg thrown twice as fast, and not even the wall breaks one that comes at 0.4 m/s", async () => {
    renderWithProviders(<EggcatchPage />);
    await scene();
    setSlider(X.play.speed, 20);
    expect(status()).toContain(broken("59.0"));
    setSlider(X.play.speed, 0.4);
    pick(X.play.wall);
    expect(status()).toContain(whole("44.8"));
  });

  it("sets up the listed toss", async () => {
    renderWithProviders(<EggcatchPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[5]));
    expect(status()).toContain(whole("44.5"));
    expect(sliderText(X.play.give)).toMatch(/^64\.0\b/);
    expect(sliderText(X.play.speed)).toMatch(/^31\.1\b/);
  });

  it("shows only the throw in the preview", async () => {
    renderWithProviders(<EggcatchPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
