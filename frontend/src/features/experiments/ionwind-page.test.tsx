/**
 * The page of the wind without a fan against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the wind at the start and at the spark's edge; too low a voltage and too close a
 * grid; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the ions and the air stand, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IonwindPage, IonwindPreview } from "./ionwind-page";

const X = E.ionwind;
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

describe("the wind without a fan", () => {
  it("draws the blower, the chart and the trick, every equation explained, 1.76 m/s at the start", async () => {
    renderWithProviders(<IonwindPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.wind, { wind: "1.76", force: "18.7", grams: "1.91", power: "1.87" }));
  });

  it("blows hardest just short of a spark, and sparks past it", async () => {
    renderWithProviders(<IonwindPage />);
    await scene();
    const edge = screen.getByRole("button", { name: X.play.edge });
    act(() => fireEvent.click(edge));
    expect(sliderText(X.play.voltage)).toMatch(/^30\.0\b/);
    expect(status()).toContain(filled(S.wind, { wind: "3.12", force: "58.5", grams: "5.97", power: "8.78" }));
    expect(edge).toBeDisabled();
    typeIn(`${X.play.gap} (mm)`, "25");
    expect(status()).toContain(filled(S.spark, { kv: "30.0", gap: "25", limit: "25" }));
  });

  it("has no wind below the onset", async () => {
    renderWithProviders(<IonwindPage />);
    await scene();
    typeIn(`${X.play.voltage} (kV)`, "7");
    expect(status()).toContain(filled(S.off, { onset: "7.0" }));
    typeIn(`${X.play.onset} (kV)`, "3");
    expect(status()).toContain("m/s");
  });

  it("sets up the measured wire", async () => {
    renderWithProviders(<IonwindPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(X.play.area)).toMatch(/^300\b/);
    expect(status()).toContain(filled(S.wind, { wind: "1.76", force: "56.1", grams: "5.72", power: "5.61" }));
  });

  it("previews the wind, no controls", async () => {
    renderWithProviders(<IonwindPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
