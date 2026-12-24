/**
 * The gecko's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the scene, the chart and the two hairs, every equation
 * explained; one undivided sole that falls; a hundredfold division that holds ten times
 * as much; the gecko's own foot, its load and its dust; the check cases' "Set it up"; and
 * the preview.
 *
 * The motion is turned down in every test, so a fall goes straight to the floor.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GeckoPage, GeckoPreview } from "./gecko-page";

const W = E.gecko;
const S = W.play.status;
const says = (line: string, foot: string, weight: string) =>
  line.replace("{{foot}}", foot).replace("{{weight}}", weight);
/** The line under the sliders: whether the gecko hangs, and both forces. */
const status = () =>
  screen.getAllByRole("status").find((element) => / N\b/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const hangs = () => screen.findByRole("img", { name: W.view_scene.hangs });
const lies = () => screen.findByRole("img", { name: W.view_scene.lies });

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

describe("the gecko on the pane", () => {
  it("draws the gecko, the chart and the hairs, every equation explained, and starts with a sole that falls", async () => {
    renderWithProviders(<GeckoPage />);
    await lies();
    for (const name of [W.view_chart, W.view_hairs]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toBe(says(S.falls, "1.46 mN", "0.686 N"));
  });

  it("holds ten times as much each time every tip is divided into a hundred, and hangs from the third", async () => {
    renderWithProviders(<GeckoPage />);
    await lies();
    press(W.play.split);
    expect(status()).toBe(says(S.falls, "14.6 mN", "0.686 N"));
    press(W.play.split);
    expect(status()).toBe(says(S.falls, "0.146 N", "0.686 N"));
    press(W.play.split);
    expect(status()).toBe(says(S.holds, "1.46 N", "0.686 N"));
    await hangs();
    press(W.play.split);
    press(W.play.split);
    expect(status()).toBe(says(S.holds, "146 N", "0.686 N"));
    expect(screen.getByRole("button", { name: W.play.split })).toBeDisabled();
  });

  it("carries two kilograms as finely divided as the gecko, and three no more", async () => {
    renderWithProviders(<GeckoPage />);
    await lies();
    press(W.play.as_gecko);
    expect(status()).toBe(says(S.holds, "23.1 N", "0.686 N"));
    setSlider(W.play.load, 2);
    expect(status()).toBe(says(S.holds, "23.1 N", "20.3 N"));
    setSlider(W.play.load, 3);
    expect(status()).toBe(says(S.falls, "23.1 N", "30.1 N"));
  });

  it("still hangs when three of a hundred tips touch, not when two do", async () => {
    renderWithProviders(<GeckoPage />);
    await lies();
    press(W.play.as_gecko);
    setSlider(W.play.touching, 3);
    expect(status()).toBe(says(S.holds, "0.694 N", "0.686 N"));
    setSlider(W.play.touching, 2);
    expect(status()).toBe(says(S.falls, "0.462 N", "0.686 N"));
  });

  it("sets up the check on the fewest tips, at which it just hangs", async () => {
    renderWithProviders(<GeckoPage />);
    await lies();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(status()).toBe(says(S.holds, "0.686 N", "0.686 N"));
  });

  it("shows only the hanging gecko in the preview", async () => {
    renderWithProviders(<GeckoPreview paused />);
    await hangs();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
