/**
 * The light-emitting diodes' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the board, the line and the warmth, every equation explained; infrared
 * and red lit at 1.7 V; the next diode by its button until all five are lit; darkness; infrared alone,
 * which no eye sees; the real board's readings; the reader's own crystal; the check cases' "Set it up";
 * and the preview.
 *
 * The motion is turned down in every test, so no electron runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LedPage, LedPreview } from "./led-page";

const W = E.led;
const S = W.play.status;
const N = W.names;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: which diodes are lit, and which comes next. */
const status = () => screen.getAllByRole("status").find((element) => / V/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const board = () => screen.findByRole("img", { name: W.view_board });
/** The line's slope as the chart writes it. */
const slope = (h: string) => screen.getByText(fill(W.chart.slope, { h }));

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

describe("light from a crystal", () => {
  it("draws the board, the line and the warmth, infrared and red lit, every equation explained", async () => {
    renderWithProviders(<LedPage />);
    await board();
    for (const name of [W.view_line, W.view_warmth]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.some, { v: "1.70", names: `${N.infrared}, ${N.red}`, next: N.own, at: "1.79" }));
    expect(slope("6.63")).toBeInTheDocument();
  });

  it("lights one diode after the other until none is left", async () => {
    renderWithProviders(<LedPage />);
    await board();
    press(W.play.next);
    expect(status()).toContain(
      fill(S.some, { v: "1.79", names: [N.infrared, N.red, N.own].join(", "), next: N.green, at: "1.86" }),
    );
    press(W.play.next);
    press(W.play.next);
    expect(status()).toBe(fill(S.all, { v: "2.32" }));
    expect(screen.getByRole("button", { name: W.play.next })).toBeDisabled();
    press(W.play.reset);
    expect(status()).toContain("1.70");
  });

  it("is dark below a volt, and says when only a camera would see the light", async () => {
    renderWithProviders(<LedPage />);
    await board();
    setSlider(W.play.supply, 0.5);
    expect(status()).toBe(fill(S.dark, { v: "0.50", next: N.infrared, at: "0.99" }));
    setSlider(W.play.supply, 1.2);
    expect(status()).toBe(`${fill(S.some, { v: "1.20", names: N.infrared, next: N.red, at: "1.55" })} ${S.unseen}`);
  });

  it("sets up the check of the line through the real board's readings", async () => {
    renderWithProviders(<LedPage />);
    await board();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[0]));
    expect(slope("6.42")).toBeInTheDocument();
    act(() => fireEvent.click(cases[1]));
    expect(slope("5.81")).toBeInTheDocument();
  });

  it("looks at the reader's own crystal once its gap is moved", async () => {
    renderWithProviders(<LedPage />);
    await board();
    setSlider(W.play.gap, 3.1);
    expect(screen.getByText("398 nm")).toBeInTheDocument();
    expect(screen.getByText(fill(W.scene.gap, { ev: "3.10" }))).toBeInTheDocument();
  });

  it("shows only the board in the preview", async () => {
    renderWithProviders(<LedPreview paused />);
    await board();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
