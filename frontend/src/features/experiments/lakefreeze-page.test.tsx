/**
 * The page of the lake that freezes from the top against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the winter's parts as
 * the day moves; the lake without the peak and the one whose ice sinks; the wind to the bottom; the
 * check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the days wait for the slider.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LakefreezePage, LakefreezePreview } from "./lakefreeze-page";

const L = E.lakefreeze;
const P = L.play;
/** A status sentence with its figures. */
const said = (text: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce((s, [key, value]) => s.replace(`{{${key}}}`, value), text);
const scene = () => screen.findByRole("img", { name: L.view.lake });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the lake that freezes from the top", () => {
  it("draws the lake, the ice and the density, every equation explained, and starts mixed at 10 °C", async () => {
    renderWithProviders(<LakefreezePage />);
    await scene();
    expect(screen.getByRole("img", { name: L.chart.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: L.density.view })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(said(P.status.mixing, { top: "10.0" }))).toBeInTheDocument();
  });

  it("keeps 4 °C at the bottom under a metre of ice on day 100", async () => {
    renderWithProviders(<LakefreezePage />);
    await scene();
    setSlider(P.day, "100");
    expect(await screen.findByText(said(P.status.ice, { ice: "99", deep: "4.0" }))).toBeInTheDocument();
  });

  it("goes down to 0 °C without the peak, and fills from the bottom if ice sinks", async () => {
    renderWithProviders(<LakefreezePage />);
    await scene();
    setSlider(P.day, "100");
    pick(P.worlds.plain);
    expect(await screen.findByText(said(P.status.ice_cold, { ice: "97" }))).toBeInTheDocument();
    pick(P.worlds.sinks);
    expect(await screen.findByText(said(P.status.filling, { share: "94" }))).toBeInTheDocument();
    setSlider(P.day, "110");
    expect(await screen.findByText(said(P.status.solid, { depth: "5.0" }))).toBeInTheDocument();
  });

  it("cools to the bottom when the wind stirs that deep, and takes the wind along to a shallower lake", async () => {
    renderWithProviders(<LakefreezePage />);
    await scene();
    setSlider(P.stir, "5");
    setSlider(P.day, "100");
    expect(await screen.findByText(said(P.status.ice_cold, { ice: "97" }))).toBeInTheDocument();
    setSlider(P.depth, "3");
    expect(sliderText(P.stir)).toMatch(/^3\.0/);
  });

  it("sets up the check of the lake whose ice sinks", async () => {
    renderWithProviders(<LakefreezePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(said(P.status.solid, { depth: "5.0" }))).toBeInTheDocument();
    expect(sliderText(P.day)).toMatch(/^106/);
  });

  it("previews the lake, no controls", async () => {
    renderWithProviders(<LakefreezePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
