/**
 * The climbing wine's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the film that climbs as the page opens; the still picture of a weeping glass for a
 * reader who asked for reduced motion; the lid that lets it run down; the drinks; the check cases' "Set it up"; and the
 * preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WineglassPage, WineglassPreview } from "./wineglass-page";

const W = E.wineglass;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** An expected text as the search by text reads the page's: its no-break spaces as plain ones. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const lid = () => screen.getByRole("switch", { name: W.play.lid });
const scene = () => screen.findByRole("img", { name: W.view_scene });

/** jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion, so the clock stands. */
const reduceMotion = () =>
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

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the wine that climbs its glass", () => {
  it("draws the glass and the chart, every equation explained, the film climbing as the page opens", async () => {
    renderWithProviders(<WineglassPage />);
    await scene();
    expect(status()).toContain(fill(S.climbs, { v: "0.68" }));
    expect(screen.getByRole("img", { name: W.view_chart })).toBeInTheDocument();
    expect(screen.getByText(plain(fill(W.chart.best, { pct: "10.5" })))).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("shows a reader who asked for reduced motion a weeping glass, not an empty one", async () => {
    reduceMotion();
    renderWithProviders(<WineglassPage />);
    await scene();
    expect(status()).toContain(fill(S.weeps, { every: "10" }));
  });

  it("runs down under a lid and climbs again without it", async () => {
    reduceMotion();
    renderWithProviders(<WineglassPage />);
    await scene();
    act(() => fireEvent.click(lid()));
    expect(lid()).toBeChecked();
    expect(status()).toContain(fill(S.drains, { v: "1.33" }));
    expect(screen.getByText(W.scene.lid)).toBeInTheDocument();
    act(() => fireEvent.click(lid()));
    expect(status()).toContain(fill(S.climbs, { v: "0.68" }));
  });

  it("climbs more slowly with beer and with spirits, and faster in a draught", async () => {
    reduceMotion();
    renderWithProviders(<WineglassPage />);
    await scene();
    press(W.play.beer);
    expect(sliderText(W.play.strength_pct)).toMatch(/^5\.0/);
    expect(status()).toContain(fill(S.climbs, { v: "0.60" }));
    press(W.play.spirit);
    expect(status()).toContain(fill(S.climbs, { v: "0.50" }));
    press(W.play.wine);
    setSlider(W.play.air_mm, 2);
    expect(status()).toContain(fill(S.climbs, { v: "2.03" }));
  });

  it("sets the check cases up, the lid with them", async () => {
    reduceMotion();
    renderWithProviders(<WineglassPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(lid()).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    expect(lid()).not.toBeChecked();
    expect(sliderText(W.play.strength_pct)).toMatch(/^60\.0/);
    expect(sliderText(W.play.air_mm)).toMatch(/^2\.2/);
  });

  it("previews the weeping glass, no controls", async () => {
    renderWithProviders(<WineglassPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
