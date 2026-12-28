/**
 * The page of the ground that turns to soup against the engine's defaults (`src/test/experiments.ts`): the cut through the ground and its
 * chart, every equation explained; Kawagishi-cho shaken until it is soup and the shaft stands out; the Old Town that holds; a depth above
 * the ground water; the check cases' "Set it up"; and the preview.
 *
 * The shaking is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LiquefactionPage, LiquefactionPreview } from "./liquefaction-page";

const X = E.liquefaction;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (...parts: [string, Record<string, string>][]) =>
  waitFor(() => expect(lines()).toContain(plain(parts.map(([sentence, values]) => fill(sentence, values)).join(" "))));
const ground = () => screen.findByRole("img", { name: X.view_scene });
/** Restart runs the clock from rest; here it goes straight to the end. */
const quake = () =>
  act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
const REST = { depth: "3.8", grains: "54", water: "18" };
const END = { n: "16.2", whole: "16.2", top: "2.1" };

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

describe("the ground that turns to soup", () => {
  it("draws the ground, the chart and the grains, every equation explained, at rest at first", async () => {
    renderWithProviders(<LiquefactionPage />);
    expect(await ground()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_grains })).toBeInTheDocument();
    // Three in the model, five in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    await says([S.rest, REST]);
  });

  it("turns Kawagishi-cho to soup, lifts the empty shaft, and is at rest again when the ground changes", async () => {
    renderWithProviders(<LiquefactionPage />);
    await ground();
    quake();
    await says([S.soup, END], [S.shaft, { rise: "0.9" }]);
    setSlider(X.play.magnitude, "5.5");
    await says([S.rest, REST]);
    quake();
    await says([S.held, { depth: "3.8", share: "38" }]);
  });

  it("holds in the Old Town, and has no water to carry the load above the ground water", async () => {
    renderWithProviders(<LiquefactionPage />);
    await ground();
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.places.old_town })));
    quake();
    await says([S.held, { depth: "7.0", share: "34" }]);
    setSlider(X.play.depth_m, "1");
    await says([S.dry, { depth: "1.0" }]);
  });

  it("bounds the soup from below too where denser load holds the sand further down", async () => {
    renderWithProviders(<LiquefactionPage />);
    const thick = (view: HTMLElement) => view.querySelectorAll('line[stroke-width="3"]');
    await ground();
    quake();
    await says([S.soup, END], [S.shaft, { rise: "0.9" }]);
    expect(thick(await ground())).toHaveLength(1);
    setSlider(X.play.magnitude, "5.5");
    setSlider(X.play.water_m, "0.5");
    quake();
    await says([S.band, { n: "3.2", whole: "3.2", top: "3.9", foot: "7.2" }]);
    expect(thick(await ground())).toHaveLength(2);
  });

  it("sets up the soup on its way up, and the shaft with its foot in the soup", async () => {
    renderWithProviders(<LiquefactionPage />);
    await ground();
    await setUp(4);
    await says([S.soup, { ...END, n: "3.9", top: "6.8" }]);
    await setUp(5);
    await says([S.soup, { ...END, top: "0.6" }], [S.shaft, { rise: "1.1" }]);
  });

  it("previews the ground, no controls", async () => {
    renderWithProviders(<LiquefactionPreview paused />);
    expect(await ground()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
