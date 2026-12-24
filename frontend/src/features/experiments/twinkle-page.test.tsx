/**
 * The twinkling star's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the star's light and
 * Jupiter's at the start; a wide star that twinkles like any other; Mars; the air too restless near
 * the horizon; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { TwinklePage, TwinklePreview } from "./twinkle-page";

const T = E.twinkle;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const sky = () => screen.findByRole("img", { name: T.view_sky });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself: what is read here does not wait for a frame.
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

describe("stars twinkle, planets do not", () => {
  it("draws the sky and both charts, every equation explained, Jupiter calm beside the star", async () => {
    renderWithProviders(<TwinklePage />);
    expect(await sky()).toBeInTheDocument();
    for (const name of [T.view_curve, T.view_size]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.calmer, { width: "224", patch: "7.6", disc: "0.5", star: "29" }));
  });

  it("has Betelgeuse twinkle like any star, and Mars at its farthest a little", async () => {
    renderWithProviders(<TwinklePage />);
    await sky();
    press(T.bodies.betelgeuse);
    await says(fill(S.alike, { width: "0.3", patch: "7.6", disc: "29", star: "29" }));
    press(T.bodies.mars);
    await says(fill(S.calmer, { width: "20", patch: "7.6", disc: "7.9", star: "29" }));
  });

  it("says when the air is too restless for the formula", async () => {
    renderWithProviders(<TwinklePage />);
    await sky();
    setSlider(T.play.altitude, "30");
    await waitFor(() => expect(status().some((text) => text?.endsWith(S.strong))).toBe(true));
    setSlider(T.play.altitude, "90");
    await waitFor(() => expect(status().some((text) => text?.endsWith(S.strong))).toBe(false));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TwinklePage />);
    await sky();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(T.play.aperture)).toMatch(/^200\b/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(T.play.altitude)).toMatch(/^30\b/));
  });

  it("previews the sky, no controls", async () => {
    renderWithProviders(<TwinklePreview paused />);
    expect(await sky()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
