/**
 * The bicycle speedometer's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the right length at the start and the display's lag; other tyres, a length too large
 * and one hardly off, and the button that puts it right; a ride too slow for the display; counting instead of timing; the
 * moment at which the bicycle stands and the display does not say so; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the wheel stands until Start, so no frame is waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BikecomputerPage, BikecomputerPreview } from "./bikecomputer-page";

const X = E.bikecomputer;
const P = X.play;
/** The words with their values, the no-break spaces as plain ones: so the search by text reads the page's. */
const fill = (words: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), words)
    .replaceAll("\u00a0", " ");
/** A sentence on the even ride and, where the display lags, the one on the stop. */
const said = (words: string, values: Record<string, string>, lag?: string) =>
  screen.findByText(fill(words, values) + (lag ? ` ${fill(P.status.lag, { lag })}` : ""));
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const wheel = () => screen.findByRole("img", { name: X.view_wheel });
const RIGHT = { period: "0.38", metres: "2.105", display: "20.0" };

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

describe("the speedometer on a bicycle", () => {
  it("draws the wheel, the ride and the two ways, every equation explained, the length right at first", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    expect(screen.getByRole("img", { name: X.view_ride })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_methods })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await said(P.status.right, RIGHT, "0.66")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.correct })).toBeDisabled();
  });

  it("reads too little on wider tyres until the length is put right", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    pick("28-622");
    expect(await said(P.status.low, { display: "19.7", truly: "20.0", error: "1.45" }, "0.84")).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: P.correct })));
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: `${P.entered} (mm)` });
    expect(field.value.replace(/\D/g, "")).toBe("2136");
    expect(screen.getByRole("button", { name: P.correct })).toBeDisabled();
  });

  it("tells a length too large and one whose error the rounding hides", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    type(P.entered, "mm", "2200");
    expect(await said(P.status.high, { display: "20.9", truly: "20.0", error: "4.51" }, "0.75")).toBeInTheDocument();
    type(P.entered, "mm", "2106");
    expect(await said(P.status.close, { display: "20.0", error: "0.05" }, "0.66")).toBeInTheDocument();
  });

  it("shows naught on a ride slower than it can tell", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    type(P.speed, "km/h", "3");
    expect(await said(P.status.slow, { truly: "3.0" })).toBeInTheDocument();
  });

  it("jumps between two whole numbers of clicks when it counts, and lags longer the longer it counts", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    pick(P.method_count);
    const second = { gate: "1", fewest: "2", most: "3", low: "15.2", high: "22.7", truly: "20.0" };
    expect(await said(P.status.jump, second, "0.22")).toBeInTheDocument();
    pick("5\u00a0s");
    const five = { gate: "5", fewest: "13", most: "14", low: "19.7", high: "21.2", truly: "20.0" };
    expect(await said(P.status.jump, five, "8.22")).toBeInTheDocument();
  });

  it("still says 11.3 km/h when the bicycle already stands", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    type(P.clock, "s", "7");
    const drawing = within(await wheel());
    expect(await drawing.findByText("11.3")).toBeInTheDocument();
    expect(drawing.getByText("0.0 km/h")).toBeInTheDocument();
  });

  it("sets a check case up: two tables, one tyre", async () => {
    renderWithProviders(<BikecomputerPage />);
    await wheel();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(await said(P.status.high, { display: "20.4", truly: "20.0", error: "1.95" }, "0.70")).toBeInTheDocument();
  });

  it("previews the wheel and the display, no controls", async () => {
    renderWithProviders(<BikecomputerPreview paused />);
    expect(await wheel()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
