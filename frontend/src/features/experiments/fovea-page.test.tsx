/**
 * The page on sharp seeing against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the letters judged by size and
 * by their neighbours; the growing page and the gaze; the screen measured and the test's letter drawn at true size;
 * the visitor's own test with its result in the chart; the check cases' "Set it up"; the preview.
 *
 * Chance is held still, so the test's letter is always the first and comes after 600 ms; its five
 * letters run on real frames, some four seconds in all.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FoveaPage, FoveaPreview } from "./fovea-page";

const C = E.fovea;
const CALIBRATE = E.blindspot.calibrate;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The cards' own lines: the page's, the measuring's, the test's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const drawn = (verdict: string) => screen.getByTestId(verdict).querySelectorAll("text").length;
const open = () => screen.findByRole("img", { name: C.view_even });
const start = fill(C.play.status.size, { read: "25", total: "63", cm: "5.8" });

beforeEach(() => {
  mockExperiments();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** One letter of the test: shown, gone, and answered with `letter`. */
async function answer(button: string, letter: string) {
  press(button);
  expect(statuses()[2]).toBe(C.test.status.look);
  await waitFor(() => expect(statuses()[2]).toBe(C.test.status.ask), { timeout: 60_000 });
  expect(screen.queryByTestId("flash")).not.toBeInTheDocument();
  press(letter);
}

describe("sharp seeing beside the gaze", () => {
  it("draws the page, the test and the chart, every equation explained", async () => {
    renderWithProviders(<FoveaPage />);
    await open();
    expect(screen.getByRole("img", { name: C.view_test })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(statuses()).toEqual([start, CALIBRATE.guess, C.test.status.idle]);
    expect([drawn("read"), drawn("small"), drawn("crowded")]).toEqual([25, 38, 0]);
    expect(screen.getAllByTestId("measured")).toHaveLength(6);
    expect(screen.queryByTestId("mine")).not.toBeInTheDocument();
  });

  it("counts the neighbours on request: 9 letters left, 16 crowded", async () => {
    renderWithProviders(<FoveaPage />);
    await open();
    expect(screen.queryByTestId("limit-crowd")).not.toBeInTheDocument();
    pick(C.play.limits.both);
    expect(statuses()[0]).toBe(fill(C.play.status.crowded, { read: "9", total: "63", cm: "5.8" }));
    expect([drawn("read"), drawn("small"), drawn("crowded")]).toEqual([9, 38, 16]);
    expect(screen.getByTestId("limit-crowd")).toBeInTheDocument();
  });

  it("lets letters that grow outward all be read from the middle, and not from beside it", async () => {
    renderWithProviders(<FoveaPage />);
    await open();
    pick(C.play.pages.grown);
    expect(statuses()[0]).toBe(fill(C.play.status.grown_all, { total: "42" }));
    expect(screen.queryByTestId("limit-size")).not.toBeInTheDocument();
    setSlider(C.play.gaze_x_mm, "60");
    await waitFor(() => expect(statuses()[0]).toBe(fill(C.play.status.grown, { read: "18", total: "42" })));
    press(C.play.middle);
    expect(statuses()[0]).toBe(fill(C.play.status.grown_all, { total: "42" }));
  });

  it("says so where every letter is readable, and where none is", async () => {
    renderWithProviders(<FoveaPage />);
    await open();
    setSlider(C.play.letter_mm, "6");
    await waitFor(() => expect(statuses()[0]).toBe(fill(C.play.status.all, { total: "63" })));
    setSlider(C.play.letter_mm, "1");
    setSlider(C.play.distance_cm, "100");
    await waitFor(() => expect(statuses()[0]).toBe(C.play.status.nowhere));
    expect(drawn("read")).toBe(0);
  });

  it("draws the test at the screen's measure", async () => {
    renderWithProviders(<FoveaPage />);
    await open();
    const width = () => parseFloat(screen.getByRole("img", { name: C.view_test }).style.width);
    const guessed = width();
    // Twice the pixels to the card, twice the pixels to the test.
    setSlider(CALIBRATE.size, String((2 * 85.6) / (25.4 / 96)));
    await waitFor(() => expect(statuses()[1]).toBe(CALIBRATE.measured));
    expect(width() / guessed).toBeCloseTo(2, 2);
  });

  it("finds the visitor's own limit after four turnings and marks it in the chart", { timeout: 180_000 }, async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<FoveaPage />);
    await open();
    await answer(C.test.start, "C");
    expect(statuses()[2]).toBe(fill(C.test.status.right, { letter: "C" }));
    await answer(C.test.again, "Z");
    expect(statuses()[2]).toBe(fill(C.test.status.wrong, { letter: "C" }));
    await answer(C.test.again, "C");
    await answer(C.test.again, "Z");
    expect(screen.queryByTestId("mine")).not.toBeInTheDocument();
    await answer(C.test.again, "C");
    // Turned at the steps 3, 4, 3 and 4: 25′ times ten to the 0.35.
    const values = { letter: "C", angle: "8.0", mine: "56", model: "25" };
    expect(statuses()[2]).toBe(fill(C.test.status.result, values));
    expect(screen.getAllByTestId("mine")).toHaveLength(1);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<FoveaPage />);
    await open();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[0]).toBe(fill(C.play.status.crowded, { read: "9", total: "63", cm: "5.8" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(statuses()[0]).toBe(start));
    expect(sliderText(C.test.angle)).toMatch(/^10\.0\b/);
    expect(screen.getByText(fill(C.test.figures, { angle: "10.0" }))).toBeInTheDocument();
  });

  it("previews the page with the gaze at rest, no controls", async () => {
    renderWithProviders(<FoveaPreview paused />);
    expect(await open()).toBeInTheDocument();
    expect(drawn("read")).toBe(25);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
