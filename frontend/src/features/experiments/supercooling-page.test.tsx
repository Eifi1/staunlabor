/**
 * The page of the water that waits against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the tap, the tap where it is too warm, the grain of ice; the check cases'
 * "Set it up"; the restart; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands still and the ice of a tap is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SupercoolingPage, SupercoolingPreview } from "./supercooling-page";

const X = E.supercooling;
const P = X.play;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const rack = () => screen.findByRole("img", { name: X.view_rack });
/** The page's own line: the tiles' status regions are empty. */
const status = () => screen.getAllByRole("status").find((each) => each.textContent) as HTMLElement;
/** A status with its figures put in; Testing Library reads hard spaces as plain ones. */
const said = (text: string, words: Record<string, string>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => words[key]).replace(/\u00a0/g, " ");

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

describe("the water that waits", () => {
  it("draws the tubes and both charts, every equation explained, ten liquid tubes at −8 °C", async () => {
    renderWithProviders(<SupercoolingPage />);
    await rack();
    for (const name of [X.view_chance, X.view_seed]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toHaveTextContent(said(P.status.start, { below: "8.0" }));
    expect(sliderText(P.below)).toMatch(/^8/);
  }, 60_000);

  it("freezes all ten at a tap, a tenth of the water ice, and nothing is left to tap", async () => {
    renderWithProviders(<SupercoolingPage />);
    await rack();
    press(P.tap);
    expect(status()).toHaveTextContent(said(P.status.tap, { below: "8.0", ice: "10" }));
    expect(screen.getByRole("button", { name: P.tap })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.ice })).toBeDisabled();
    press(PLAY.restart);
    expect(screen.getByRole("button", { name: P.tap })).toBeEnabled();
  }, 60_000);

  it("stays liquid at a tap where it is too warm, and freezes at a grain of ice", async () => {
    renderWithProviders(<SupercoolingPage />);
    await rack();
    setSlider(P.below, "2");
    press(P.tap);
    expect(status()).toHaveTextContent(said(P.status.weak, { limit: "3.15" }));
    press(P.ice);
    expect(status()).toHaveTextContent(said(P.status.ice, { below: "2.0", ice: "3" }));
  }, 60_000);

  it("sets the check cases' water and cold up, all liquid again", async () => {
    renderWithProviders(<SupercoolingPage />);
    await rack();
    press(P.tap);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.below)).toMatch(/^5\.1/);
    expect(screen.getByRole("radio", { name: P.iodide })).toBeChecked();
    expect(status()).toHaveTextContent(said(P.status.start, { below: "5.1" }));
    pick(P.glass);
    expect(screen.getByRole("radio", { name: P.glass })).toBeChecked();
  }, 60_000);

  it("previews the tubes, no controls", async () => {
    renderWithProviders(<SupercoolingPreview paused />);
    expect(await rack()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
