/**
 * The page of the clip on the finger against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the start's reading; hardly
 * any red light, and the reading stands; the veins that beat along; the bare law; the check cases'
 * "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the beat stands still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OximeterPage, OximeterPreview } from "./oximeter-page";

const X = E.oximeter;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const view = () => screen.findByRole("img", { name: X.view_clip });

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

describe("red light through the finger", () => {
  it("draws the clip, the dips, the reading and the two pigments, every equation explained", async () => {
    renderWithProviders(<OximeterPage />);
    await view();
    for (const name of [X.view_trace, X.view_reading, X.view_spectrum]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(X.sweet.beat)).toBeInTheDocument();
  });

  it("starts at 98 per cent and reads 97.9", async () => {
    renderWithProviders(<OximeterPage />);
    await view();
    expect(status()).toContain(fill(X.play.status.fits, { read: "97.9", arteries: "98.0" }));
  });

  it("reads the same with hardly any red light and with a weak beat", async () => {
    renderWithProviders(<OximeterPage />);
    await view();
    press(X.play.dim);
    expect(sliderText(X.play.red_through)).toMatch(/0.01/);
    expect(status()).toContain(fill(X.play.status.dim, { read: "97.9", arteries: "98.0" }));
    press(X.play.weak);
    expect(status()).toContain(fill(X.play.status.dim, { read: "97.9", arteries: "98.0" }));
  });

  it("reads too little when the veins beat along, and comes back", async () => {
    renderWithProviders(<OximeterPage />);
    await view();
    press(X.play.moved);
    expect(status()).toContain(fill(X.play.status.veins, { read: "87.7", arteries: "98.0" }));
    press(X.play.back);
    expect(status()).toContain(fill(X.play.status.fits, { read: "97.9", arteries: "98.0" }));
  });

  it("strays low down", async () => {
    renderWithProviders(<OximeterPage />);
    await view();
    setSlider(X.play.saturation, "70");
    expect(status()).toContain(fill(X.play.status.low, { read: "66.7", arteries: "70.0" }));
  });

  it("sets up the bare law's reading", async () => {
    renderWithProviders(<OximeterPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(fill(X.play.status.law, { read: "91.6", arteries: "98.0" })));
  });

  it("previews the clip, no controls", async () => {
    renderWithProviders(<OximeterPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
