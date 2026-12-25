/**
 * The warm wind from the cold mountain, the page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the scene, the shares and the trick, every equation explained; the air ready in the
 * valley; from the valley 25.7 °C with 4.3 g/kg of rain, from the crest's height 26.3 °C with none; dry air that parts
 * the two; a lower crest that takes the air's height down with it; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the air waits for the start.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FoehnPage, FoehnPreview } from "./foehn-page";

const M = E.foehn;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: where the air is. */
const status = () => screen.getAllByRole("status").find((element) => /°C/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });
/** A figure shown somewhere on the page: in a tile or a drawing. */
const shows = (text: string) => screen.queryAllByText(text).length > 0;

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

describe("the warm wind from the cold mountain", () => {
  it("draws the mountain, the shares and the trick, every equation explained, the air ready in the valley", async () => {
    renderWithProviders(<FoehnPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(M.play.status.ready, { z: "0", t: "15.0" }));
    expect(shows("25.7 °C") && shows("4.3") && shows("429")).toBe(true);
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("brings the air from high up down as warm, without a cloud", async () => {
    renderWithProviders(<FoehnPage />);
    await scene();
    press(M.play.from_aloft);
    await waitFor(() => expect(status()).toBe(fill(M.play.status.ready, { z: "3,000", t: "−3.0" })));
    expect(shows("26.3 °C") && shows("11.3 K")).toBe(true);
    expect(screen.getByText(M.play.no_cloud)).toBeInTheDocument();
    press(M.play.from_valley);
    await waitFor(() => expect(screen.queryByText(M.play.no_cloud)).not.toBeInTheDocument());
  });

  it("parts the two ways in dry air", async () => {
    renderWithProviders(<FoehnPage />);
    await scene();
    setSlider(M.play.humidity, "40");
    await waitFor(() => expect(shows("19.1 °C")).toBe(true));
    press(M.play.from_aloft);
    await waitFor(() => expect(shows("26.3 °C")).toBe(true));
  });

  it("keeps the air at the crest's height as the crest comes down", async () => {
    renderWithProviders(<FoehnPage />);
    await scene();
    press(M.play.from_aloft);
    setSlider(M.play.crest, "1000");
    await waitFor(() => expect(sliderText(M.play.source)).toMatch(/^1,?000\b/));
  });

  it("sends the air on its way, and sets up a case", async () => {
    renderWithProviders(<FoehnPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).not.toBe(fill(M.play.status.ready, { z: "0", t: "15.0" })));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toBe(fill(M.play.status.ready, { z: "1,000", t: "9.0" })));
  });

  it("previews the air over the mountain, no controls", async () => {
    renderWithProviders(<FoehnPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
