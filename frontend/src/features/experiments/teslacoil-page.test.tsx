/**
 * The page of the coil that throws sparks against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the highest voltage in tune and out of tune; a
 * capacitor too small for sparks; the moment set by hand; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the drawing stands at the spark, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TeslacoilPage, TeslacoilPreview } from "./teslacoil-page";

const X = E.teslacoil;
const S = X.play.status;
const filled = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the coil that throws sparks", () => {
  it("draws the coil, the voltages and the tuning, every equation explained, 805 kV in tune", async () => {
    renderWithProviders(<TeslacoilPage />);
    expect(await scene()).toHaveTextContent("20.0 kV");
    for (const name of [X.view_chart, X.view_tuning]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.peak, { u: "805", us: "21.6", pct: "86" }));
    expect(status()).toContain(S.tuned);
    expect(status()).toContain(filled(S.sparks, { breaks: "450" }));
  });

  it("reaches 566 kV with the lower circuit a tenth too slow", async () => {
    renderWithProviders(<TeslacoilPage />);
    await scene();
    typeIn(`${X.play.tuning} (%)`, "-10");
    expect(status()).toContain(filled(S.peak, { u: "566", us: "15.6", pct: "43" }));
    expect(status()).toContain(filled(S.detuned, { pct: "69" }));
    expect(status()).not.toContain(S.tuned);
  });

  it("throws no sparks with a small capacitor", async () => {
    renderWithProviders(<TeslacoilPage />);
    await scene();
    typeIn(`${X.play.capacitor} (nF)`, "5");
    expect(status()).toContain(filled(S.peak, { u: "262", us: "21.6", pct: "86" }));
    expect(status()).toContain(filled(S.dark, { breaks: "450" }));
  });

  it("shows the moment set by hand: nearly all the energy above", async () => {
    renderWithProviders(<TeslacoilPage />);
    await scene();
    typeIn(`${X.play.time} (µs)`, "21.6");
    expect(await scene()).toHaveTextContent("86 %");
  });

  it("sets up Drude's losses, stopped at the highest voltage, and the circuits out of tune", async () => {
    renderWithProviders(<TeslacoilPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.coupling)).toMatch(/^0\.6/);
    expect(sliderText(X.play.time)).toMatch(/^2\.9/);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(filled(S.detuned, { pct: "69" }));
  });

  it("previews the run, no controls", async () => {
    renderWithProviders(<TeslacoilPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
