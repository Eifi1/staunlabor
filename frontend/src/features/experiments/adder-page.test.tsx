/**
 * Reckoning with switches against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the gates the port's (held to the
 * engine by `simulate.test.ts`): the row, the open place, the trick's drawings
 * and the wider rows, every equation explained; a switch thrown by mouse and
 * keyboard; the longest carry step by step, its false numbers on the way; the
 * reading with a sign; the place of nine NAND; the check cases' "Set it up";
 * and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AdderPage, AdderPreview } from "./adder-page";
import { useTried } from "./tried";

const X = E.adder;
const P = X.play;
const W = X.wide;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
/** The lines under the two cards' controls: the row's, then the wider row's. */
const status = (card: 0 | 1) =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[card];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ready = () => screen.findByRole("img", { name: X.view_place.five });
/** A figure tile's text, found by its label. */
const tile = (label: string, which = 0) =>
  screen.getAllByText(label)[which].closest(".\\@container")?.textContent ?? "";
const knob = (number: "A" | "B", value: number, state: 0 | 1) =>
  screen.getByRole("button", { name: fill(X.row.switch, { number, value, state }) });
/** One gate's step after another until the row is at rest: what the lamps showed on the way. */
function stepped(): string[] {
  const lines: string[] = [];
  for (let k = 0; k < 20 && !screen.getByRole("button", { name: P.step }).hasAttribute("disabled"); k++) {
    press(P.step);
    lines.push(status(0));
  }
  return lines;
}
const sum = (text: string, total: number) => fill(P.status.sum, { sum: text, total });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("reckoning with switches", () => {
  it("draws the row, a place, the trick and the wider rows, every equation explained, 6 + 7 at rest", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    for (const name of [X.view_count, X.view_circuits, X.view_runs])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Eight in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status(0)).toBe(sum("6 + 7", 13));
    expect(tile(P.carries)).toContain("2");
    expect(tile(P.gates)).toContain("20");
    expect(screen.getByRole("button", { name: P.step })).toBeDisabled();
  });

  it("adds what the switches say, thrown with a click or from the keyboard", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    act(() => fireEvent.click(knob("A", 1, 0)));
    expect(knob("A", 1, 1)).toHaveAttribute("aria-pressed", "true");
    stepped();
    expect(status(0)).toBe(sum("7 + 7", 14));
    act(() => fireEvent.keyDown(knob("B", 2, 1), { key: "Enter" }));
    stepped();
    expect(status(0)).toBe(sum("7 + 5", 12));
    press(fill(X.row.ninth, { state: 0 }));
    stepped();
    expect(status(0)).toBe(sum("7 + 5 + 1", 13));
    press(P.clear);
    stepped();
    expect(status(0)).toBe(sum("0 + 0", 0));
  });

  it("runs the carry through every place, false numbers on the lamps until it is there", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    press(P.longest);
    const lines = stepped();
    const shown = [15, 14, 12, 12, 8, 8, 0].map((value, k) => fill(P.status.running, { step: k + 1, value }));
    expect(lines.slice(0, -1)).toEqual(shown);
    expect(lines.at(-1)).toBe(fill(P.status.over, { sum: "15 + 1", total: 16, shown: 0 }));
    expect(tile(P.steps)).toContain("8");
    expect(tile(P.carries)).toContain("4");
    // Once more from where the change began.
    press(P.again);
    expect(status(0)).toBe(fill(P.status.running, { step: 0, value: 15 }));
  });

  it("takes away by turning B into −B, and says where four places are too few", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    press(P.negate);
    stepped();
    expect(status(0)).toBe(fill(P.status.signed, { sum: "6 + (−8) + 1", total: "−1" }));
    press(P.negate);
    stepped();
    expect(status(0)).toBe(fill(P.status.signed_over, { sum: "6 + 7", total: 13, shown: "−3" }));
  });

  it("opens another place, and builds each of nine NAND", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    choose("4");
    expect(screen.getByText(fill(P.place_caption.five, { value: 4 }))).toBeInTheDocument();
    press(fill(X.row.place, { value: 8 }));
    expect(screen.getByRole("radio", { name: "8" })).toBeChecked();
    choose(P.builds.nand);
    expect(screen.getByRole("img", { name: X.view_place.nand })).toBeInTheDocument();
    expect(tile(P.gates)).toContain("36");
    expect(status(0)).toBe(sum("6 + 7", 13));
  });

  it("widens the row to 64 places and draws new numbers", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    expect(status(1)).toBe(fill(W.status, { longest: 4, largest: "1,099,511,627,775" }));
    expect(tile(W.mean)).toContain("4.6");
    setSlider(W.width, 64);
    await waitFor(() => expect(status(1)).toContain("18,446,744,073,709,551,615"));
    expect(tile(W.steps)).toContain("129");
    const before = status(1);
    for (let k = 0; k < 5 && status(1) === before; k++) press(W.again);
    expect(status(1)).not.toBe(before);
  });

  it("sets up the cases: Leibniz's 5 + 11, −1 + 3 with a sign, 32 places", async () => {
    renderWithProviders(<AdderPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status(0)).toBe(fill(P.status.over, { sum: "5 + 11", total: 16, shown: 0 })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status(0)).toBe(fill(P.status.signed, { sum: "−1 + 3", total: 2 })));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(tile(W.steps)).toContain("65"));
  });

  it("previews the row, without the controls", async () => {
    renderWithProviders(<AdderPreview paused />);
    await screen.findByRole("img", { name: X.view_row });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
