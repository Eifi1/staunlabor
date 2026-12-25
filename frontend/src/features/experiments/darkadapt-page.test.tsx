/**
 * The dark's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; the cats one by one, the cones and then the rods; the white lamp that takes two away and the
 * red one that takes none; the lamp switched on at the minute shown; the check cases' "Set it up"; and the preview.
 *
 * The reader here asked for reduced motion, so the night stands still until the minute is set.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DarkadaptPage, DarkadaptPreview } from "./darkadapt-page";

const X = E.darkadapt;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const rods = (min: string, seen: string) => fill(S.rods, { min, seen, all: "6", coloured: "2" });
const cones = (min: string, seen: string) => fill(S.cones, { min, seen, all: "6" });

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

describe("half an hour in the dark", () => {
  it("draws the cats, the night and the trick, every equation explained, and begins with one cat", async () => {
    renderWithProviders(<DarkadaptPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(cones("0.0", "1"));
    expect(screen.getByText(fill(X.trick.light, { n: "214" }))).toBeInTheDocument();
  });

  it("finds the cats one by one, first with the cones, then with the rods", async () => {
    renderWithProviders(<DarkadaptPage />);
    await scene();
    setSlider(X.play.minute, 5);
    expect(status()).toContain(cones("5.0", "2"));
    setSlider(X.play.minute, 12);
    expect(status()).toContain(rods("12.0", "3"));
    setSlider(X.play.minute, 25);
    expect(status()).toContain(rods("25.0", "6"));
  });

  it("computes no cats while the lamp shines, loses two cats to white and none to red", async () => {
    renderWithProviders(<DarkadaptPage />);
    await scene();
    setSlider(X.play.minute, 30.5);
    expect(status()).toContain(fill(S.lit, { min: "30.5" }));
    setSlider(X.play.minute, 31);
    expect(status()).toContain(rods("31.0", "4"));
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.lamp_red })));
    expect(status()).toContain(rods("31.0", "6"));
  });

  it("switches the lamp on at the minute shown, and has no such button without a lamp", async () => {
    renderWithProviders(<DarkadaptPage />);
    await scene();
    setSlider(X.play.minute, 25);
    const now = () => screen.getByRole("button", { name: X.play.lamp_now });
    act(() => fireEvent.click(now()));
    expect(status()).toContain(fill(S.lit, { min: "25.0" }));
    expect(sliderText(X.play.lamp_min)).toMatch(/^25/);
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.lamp_none })));
    expect(now()).toBeDisabled();
    expect(status()).toContain(rods("25.0", "6"));
  });

  it("sets the check cases up at the minute they speak of", async () => {
    renderWithProviders(<DarkadaptPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(cones("7.5", "2"));
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(rods("31.0", "6"));
  });

  it("previews the cats, no controls", async () => {
    renderWithProviders(<DarkadaptPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.minute, { min: "16.0" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
