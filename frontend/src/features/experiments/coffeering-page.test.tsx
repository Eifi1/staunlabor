/**
 * The page of the coffee stain's rim, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained, the drop still wet; the coffee at the edge as time is moved, in each of the three airs; the way back to
 * the start; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoffeeringPage, CoffeeringPreview } from "./coffeering-page";

const X = E.coffeering;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** The page's own line, found by its words: the kit's tiles have status regions too. */
const says = (line: string) =>
  screen.getAllByRole("status").some((element) => plain(element.textContent ?? "") === plain(line));
/** Types a value into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_drop });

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

describe("the coffee stain's rim", () => {
  it("draws the drop, the chart and the balance, every equation explained, the drop still wet", async () => {
    renderWithProviders(<CoffeeringPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_rim })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_balance })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(says(S.wet)).toBe(true);
    expect(screen.getByTestId("clock")).toHaveTextContent("0 s");
  });

  it("brings half of the coffee to the edge after 70% of the time, and all of it at the end", async () => {
    renderWithProviders(<CoffeeringPage />);
    await scene();
    type(P.done, "%", "70");
    expect(says(fill(S.moves, { time: "26 min", gone: "70", ring: "50" }))).toBe(true);
    type(P.done, "%", "100");
    expect(says(fill(S.dry_rim, { time: "37 min" }))).toBe(true);
    type(P.radius_mm, "mm", "1.5");
    expect(says(fill(S.dry_rim, { time: "9 min" }))).toBe(true);
  });

  it("brings it later with water all round, and not at all under the lid", async () => {
    renderWithProviders(<CoffeeringPage />);
    await scene();
    type(P.done, "%", "90");
    pick(P.airs.bath);
    expect(says(fill(S.moves, { time: "33 min", gone: "90", ring: "47" }))).toBe(true);
    pick(P.airs.hole);
    expect(says(fill(S.stays, { time: "33 min", gone: "90" }))).toBe(true);
    type(P.done, "%", "100");
    expect(says(fill(S.dry_even, { time: "37 min" }))).toBe(true);
  });

  it("starts again from the wet drop", async () => {
    renderWithProviders(<CoffeeringPage />);
    await scene();
    type(P.done, "%", "50");
    expect(says(S.wet)).toBe(false);
    press("Start again");
    expect(says(S.wet)).toBe(true);
  });

  it("sets up the check of the drop with water round it", async () => {
    renderWithProviders(<CoffeeringPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(screen.getByRole("radio", { name: P.airs.bath })).toBeChecked();
    expect(says(fill(S.moves, { time: "33 min", gone: "90", ring: "47" }))).toBe(true);
  });

  it("shows only the drop in the preview, partly dry", async () => {
    renderWithProviders(<CoffeeringPreview paused />);
    await scene();
    expect(screen.getByTestId("clock")).toHaveTextContent("22 min");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
