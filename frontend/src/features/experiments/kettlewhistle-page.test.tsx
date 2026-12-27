/**
 * The whistling kettle's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; 2098 Hz at the start, an octave more at twice the heat, 885 Hz through holes a
 * millimetre wider; the chamber's tone while the boil is weak; the heat set to the spout's tone; the check cases' "Set it
 * up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the rings stand, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { KettlewhistlePage, KettlewhistlePreview } from "./kettlewhistle-page";

const X = E.kettlewhistle;
const S = X.play.status;
/** A status line with its frequency, written as the page's formatter writes it. */
const filled = (line: string, key: "hz" | "own", hz: number) => line.replace(`{{${key}}}`, formatNumber(hz, 0, "en"));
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

describe("the whistling kettle", () => {
  it("draws the whistle, the chart and the trick, every equation explained, 2098 Hz at the start", async () => {
    renderWithProviders(<KettlewhistlePage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(filled(S.rings, "hz", 2098));
    expect(status()).toContain(filled(S.spout, "own", 1967));
  });

  it("whistles an octave higher at twice the heat, and far lower through wider holes", async () => {
    renderWithProviders(<KettlewhistlePage />);
    await scene();
    typeIn(`${X.play.power} (W)`, "600");
    expect(status()).toContain(filled(S.rings, "hz", 4196));
    typeIn(`${X.play.power} (W)`, "300");
    typeIn(`${X.play.hole} (mm)`, "4");
    expect(status()).toContain(filled(S.rings, "hz", 885));
  });

  it("keeps the chamber's tone while the boil is weak", async () => {
    renderWithProviders(<KettlewhistlePage />);
    await scene();
    for (const power of ["60", "120"]) {
      typeIn(`${X.play.power} (W)`, power);
      expect(status()).toContain(filled(S.chamber, "hz", 939));
    }
    expect(screen.queryByText(X.play.path)).not.toBeInTheDocument();
  });

  it("sets the heat to the spout's tone, and cannot where no heat reaches it", async () => {
    renderWithProviders(<KettlewhistlePage />);
    await scene();
    const button = () => screen.getByRole("button", { name: X.play.to_spout });
    act(() => fireEvent.click(button()));
    expect(status()).toContain(filled(S.rings, "hz", 1967));
    expect(status()).toContain(S.on);
    typeIn(`${X.play.hole} (mm)`, "6");
    expect(button()).toBeDisabled();
  });

  it("sets up the full boil and the chamber's tone", async () => {
    renderWithProviders(<KettlewhistlePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(status()).toContain(filled(S.rings, "hz", 1770));
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toContain(filled(S.chamber, "hz", 939));
  });

  it("previews the whistle at work, no controls", async () => {
    renderWithProviders(<KettlewhistlePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
