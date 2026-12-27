/**
 * The page on what makes a cake rise, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the cake that sets and the one taken out too early; the acids that wait for the heat; a batter without a bubble; a
 * check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and a cake taken out is cold at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BakingpowderPage, BakingpowderPreview } from "./bakingpowder-page";

const X = E.bakingpowder;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** Whether the line under the sliders says `line`, its spaces plain. */
const said = (line: string) =>
  screen.getAllByRole("status").some((element) => plain(element.textContent ?? "") === line);
/** Types a value into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const takeOut = () => screen.getByRole("button", { name: P.take_out });
const scene = () => screen.findByRole("img", { name: X.view_cake });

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

describe("the cake and its borrowed steam", () => {
  it("draws the cake, its course and a teaspoon's gas, every equation explained, the batter still cold", async () => {
    renderWithProviders(<BakingpowderPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_gas })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(said(fill(S.warming, { now: "0.78" }))).toBe(true);
    expect(drawing).toHaveTextContent("20 °C");
    expect(takeOut()).toBeDisabled();
  });

  it("falls when it is taken out at 75 °C, and stands once the crumb has set", async () => {
    renderWithProviders(<BakingpowderPage />);
    const drawing = await scene();
    type(P.heat, "°C", "75");
    expect(said(fill(S.releasing, { now: "1.30" }))).toBe(true);
    act(() => fireEvent.click(takeOut()));
    expect(said(fill(S.fallen, { peak: "75", top: "1.30", now: "0.96" }))).toBe(true);
    expect(drawing).toHaveTextContent(X.cake.out);
    expect(takeOut()).toBeDisabled();
    type(P.heat, "°C", "90");
    expect(drawing).toHaveTextContent(X.cake.oven);
    expect(said(fill(S.set, { now: "1.83", sets: "85" }))).toBe(true);
    act(() => fireEvent.click(takeOut()));
    expect(said(fill(S.stands, { now: "1.83" }))).toBe(true);
  });

  it("keeps the gas that waits for the heat when the cold gas has gone", async () => {
    renderWithProviders(<BakingpowderPage />);
    const drawing = await scene();
    type(P.heat, "°C", "85");
    type(P.escaped, "%", "100");
    pick("100 %");
    expect(drawing).toHaveTextContent("0.70 L");
    expect(screen.getByText(P.kinds.tartar)).toBeInTheDocument();
    pick("10 %");
    expect(drawing).toHaveTextContent("1.72 L");
  });

  it("stays flat without powder and air", async () => {
    renderWithProviders(<BakingpowderPage />);
    const drawing = await scene();
    type(P.powder, "g", "0");
    type(P.air, "mL", "0");
    type(P.heat, "°C", "90");
    expect(said(fill(S.flat, { now: "0.56" }))).toBe(true);
    expect(drawing).toHaveTextContent(X.cake.no_bubble);
  });

  it("sets up the check of the cake that came out too early", async () => {
    renderWithProviders(<BakingpowderPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(screen.getByRole("radio", { name: "100 %" })).toBeChecked();
    expect(drawing).toHaveTextContent(X.cake.out);
    expect(drawing).toHaveTextContent("1.02 L");
  });

  it("shows only the cake in the preview, warm already", async () => {
    renderWithProviders(<BakingpowderPreview paused />);
    expect(await scene()).toHaveTextContent("60 °C");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
