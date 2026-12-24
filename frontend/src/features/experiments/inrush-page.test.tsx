/**
 * The page of the bulb at switching on against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the lamp, its curves and the trick's chart, every
 * equation explained; off at first; the thin place that melts after 21 ms; the same lamp
 * saved by a slow voltage and by a warm wire; an even wire; one that is too thin for steady
 * light too; a moment on the way; the check cases' "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so switching on goes straight to the end and no
 * frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { InrushPage, InrushPreview } from "./inrush-page";

const W = E.inrush;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: off, on its way, burnt out or held. */
const status = () => screen.getAllByRole("status").find((element) => / K/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const melted = (ms: string, wire: string) => fill(S.melted, { ms, wire });
const held = (peak: string, spot: string) => fill(S.held, { peak, spot });

beforeEach(() => {
  mockExperiments();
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

describe("the bulb at switching on", () => {
  it("draws the lamp, the curves and the trick, every equation explained, the lamp off at first", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    for (const name of [W.view_chart, W.view_limit]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.off, { k: "293" }));
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
  });

  it("burns out after 21 ms at a place that steady light would not have melted", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    press(W.play.switch_on);
    expect(status()).toBe(`${melted("21", "1,849")} ${fill(S.would_hold, { spot: "3,054" })}`);
    expect(screen.getByText(W.scene.parted)).toBeInTheDocument();
  });

  it("holds if the voltage rises slowly, or if the wire is warm before", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    setSlider(W.play.ramp, 0.5);
    expect(status()).toBe(fill(S.off, { k: "293" }));
    press(W.play.switch_on);
    expect(status()).toBe(held("3,061", "3,054"));
    setSlider(W.play.ramp, 0);
    setSlider(W.play.start, 800);
    press(W.play.switch_on);
    expect(status()).toBe(held("3,291", "3,054"));
  });

  it("holds with an even wire, and melts even in steady light with 35 % gone", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    setSlider(W.play.thinner, 0);
    press(W.play.switch_on);
    expect(status()).toBe(fill(S.even, { wire: "2,814" }));
    setSlider(W.play.thinner, 35);
    press(W.play.switch_on);
    expect(status()).toContain(S.never_holds);
  });

  it("shows a moment on the way", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    setSlider(W.play.time, 10);
    expect(status()).toMatch(/10 ms/);
    expect(status()).not.toContain(S.would_hold);
  });

  it("takes another lamp, off again", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    press(W.play.switch_on);
    pick("10 W");
    expect(status()).toBe(fill(S.off, { k: "293" }));
    press(W.play.switch_on);
    expect(status()).toBe(held("3,105", "2,537"));
  });

  it("sets up the check of the place 1 % thinner, once all has happened", async () => {
    renderWithProviders(<InrushPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(status()).toBe(held("2,846", "2,836"));
  });

  it("shows only the lamp in the preview", async () => {
    renderWithProviders(<InrushPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
