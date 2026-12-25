/**
 * The page "One voice in the crowd" against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; one ear and both; the noise ahead, behind and beside; a loud tone, a high one and
 * a quiet one; the headphones; the check cases' "Set it up"; no sound without Web Audio; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the noise stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CocktailPage, CocktailPreview } from "./cocktail-page";

const X = E.cocktail;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_party });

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

describe("one voice in the crowd", () => {
  it("draws the listener and both charts, every equation explained, and hears the tone with both ears", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    for (const name of [X.view_around, X.view_pitch]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // One in the trick, three in the model, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toContain(fill(S.both_heard, { s: "3.6" }));
  });

  it("loses the tone with one ear", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    choose(X.play.ears_one);
    expect(status()).toContain(fill(S.one_lost, { l: "6.0" }));
    expect(screen.getByText(X.scene.plugged)).toBeInTheDocument();
  });

  it("gains nothing from a noise ahead or behind, and too little from one just beside the voice", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    for (const deg of [0, 180]) {
      setSlider(X.play.noise, deg);
      expect(status()).toContain(fill(S.no_gain, { s: "6.0" }));
    }
    setSlider(X.play.noise, 10);
    expect(status()).toContain(fill(S.both_lost, { g: "1.8", s: "4.2" }));
  });

  it("says so when one ear is enough, and when the tone is too high for the ears to compare", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    setSlider(X.play.level, 4);
    expect(status()).toContain(fill(S.loud, { l: "4.0" }));
    setSlider(X.play.level, -6);
    act(() => fireEvent.click(screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) })[2]));
    // The flipped tone at 1000 Hz: 6.1 dB, just enough.
    expect(status()).toContain(fill(S.both_heard, { s: "0.1" }));
  });

  it("flips the tone in the headphones, where there is no direction to choose", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    choose(X.play.kind_flipped);
    expect(status()).toContain(fill(S.both_heard, { s: "4.7" }));
    expect(screen.queryByRole("slider", { name: X.play.noise })).toBeNull();
    expect(screen.queryByRole("img", { name: X.view_around })).toBeNull();
    choose(X.play.kind_room);
    expect(screen.getByRole("slider", { name: X.play.noise })).toBeInTheDocument();
  });

  it("sets up the check with the noise behind", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    act(() => fireEvent.click(screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) })[3]));
    expect(sliderText(X.play.noise)).toContain("180");
    expect(status()).toContain(fill(S.no_gain, { s: "6.0" }));
  });

  it("offers no sound where the browser has none", async () => {
    renderWithProviders(<CocktailPage />);
    await scene();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
  });

  it("shows only the listener in the preview", async () => {
    renderWithProviders(<CocktailPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
