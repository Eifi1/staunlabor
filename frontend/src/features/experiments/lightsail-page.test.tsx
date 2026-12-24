/**
 * The page of the light that pushes against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's sail as far out
 * as Mars; tilted the other way, down to the Sun; facing the Sun, where it falls back; IKAROS, too
 * heavy to get anywhere; the edge to the light; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the flight stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LightsailPage, LightsailPreview } from "./lightsail-page";

const X = E.lightsail;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const view = () => screen.findByRole("img", { name: X.view_sail });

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

describe("the light that pushes", () => {
  it("draws the way, the distance and the push's parts, every equation explained", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    expect(screen.getByRole("img", { name: X.view_distance })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_parts })).toBeInTheDocument();
    // Four in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(X.sweet.brake)).toBeInTheDocument();
  });

  it("starts with a sail that is as far out as Mars after 6.6 months", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    expect(status()).toContain(fill(X.play.status.mars, { months: "6.6" }));
  });

  it("sails to the Sun when it is tilted the other way", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    press(X.play.in);
    expect(sliderText(X.play.tilt)).toMatch(/35/);
    expect(status()).toContain(fill(X.play.status.near, { months: "12.6" }));
    press(X.play.out);
    expect(status()).toContain(fill(X.play.status.mars, { months: "6.6" }));
  });

  it("falls back when it faces the Sun, and gets no push edge on", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    setSlider(X.play.tilt, "0");
    expect(status()).toContain(fill(X.play.status.flat, { far: "1.38" }));
    setSlider(X.play.tilt, "90");
    expect(status()).toContain(X.play.status.edge);
  });

  it("says that a sail tilted a little swings out and back, not that it drifts", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    for (const [tilt, near, far] of [
      ["-3", "0.81", "1.31"],
      ["-2", "0.87", "1.33"],
      ["1", "1.00", "1.46"],
    ]) {
      setSlider(X.play.tilt, tilt);
      expect(status()).toContain(fill(X.play.status.swings, { near, far }));
    }
  });

  it("shows how little IKAROS gets anywhere, and goes back to the light sail", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    press(X.play.ikaros);
    expect(sliderText(X.play.mass)).toMatch(/310/);
    expect(status()).toContain(fill(X.play.status.slow, { far: "1.01" }));
    press(X.play.light);
    expect(sliderText(X.play.mass)).toMatch(/100/);
  });

  it("sets up the heavy sail's slow spiral", async () => {
    renderWithProviders(<LightsailPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.mass)).toMatch(/500/));
    expect(status()).toContain(fill(X.play.status.slow, { far: "1.36" }));
  });

  it("previews the flight, no controls", async () => {
    renderWithProviders(<LightsailPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
