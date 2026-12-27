/**
 * The bicycle pump's page, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained; a quick
 * stroke and a slow one; the heat by the pressure alone; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and the piston stands late in its stroke, the valve open.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BicyclepumpPage, BicyclepumpPreview } from "./bicyclepump-page";

const X = E.bicyclepump;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's own line; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = [S.quick, S.slow].map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (text: string, celsius: string, work: string, other: string) =>
  plain(text.replace("{{celsius}}", celsius).replace("{{work}}", work).replace("{{other}}", other));
const fieldOf = (label: string, unit: string) => screen.getByRole("textbox", { name: `${label} (${unit})` });
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(fieldOf(label, unit), { target: { value } });
  fireEvent.blur(fieldOf(label, unit));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_pump });
/** What the drawing says, its spaces plain. */
const drawn = (drawing: HTMLElement) => plain(drawing.textContent ?? "");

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

describe("the bicycle pump gets warm", () => {
  it("draws the pump and its charts, every equation explained, the air at 236 °C", async () => {
    renderWithProviders(<BicyclepumpPage />);
    const drawing = await scene();
    expect(drawn(drawing)).toContain("236 °C");
    expect(drawn(drawing)).toContain("295 N");
    expect(drawn(drawing)).toContain(X.drawn.open);
    for (const name of [X.view_force, X.view_heat]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(says(S.quick, "236", "38.5 J", "28.9 J"));
  });

  it("stays cool and costs less in a slow stroke", async () => {
    renderWithProviders(<BicyclepumpPage />);
    const drawing = await scene();
    pick(P.slow);
    expect(status()).toBe(says(S.slow, "20", "28.9 J", "38.5 J"));
    expect(drawn(drawing)).toContain("20 °C");
    expect(drawn(drawing)).toContain("295 N");
    pick(P.quick);
    expect(status()).toBe(says(S.quick, "236", "38.5 J", "28.9 J"));
  });

  it("heats the air by the tyre's pressure, not by the tyre's size", async () => {
    renderWithProviders(<BicyclepumpPage />);
    const drawing = await scene();
    type(P.bar, "bar", "2");
    expect(status()).toBe(says(S.quick, "127", "19.1 J", "16.3 J"));
    type(P.tyre, "L", "5.4");
    expect(status()).toBe(says(S.quick, "127", "19.1 J", "16.3 J"));
    type(P.bore, "mm", "18");
    expect(drawn(drawing)).toContain("127 °C");
    expect(drawn(drawing)).toContain("51 N");
  });

  it("sets up a check case's pump", async () => {
    renderWithProviders(<BicyclepumpPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(5);
    act(() => fireEvent.click(cases[1]));
    expect(fieldOf(P.bore, "mm")).toHaveValue("15");
    expect(fieldOf(P.stroke, "cm")).toHaveValue("10");
    act(() => fireEvent.click(cases[4]));
    expect(fieldOf(P.bar, "bar")).toHaveValue("2.4");
    expect(fieldOf(P.stroke, "cm")).toHaveValue("30");
  });

  it("shows only the pump in the preview", async () => {
    renderWithProviders(<BicyclepumpPreview paused />);
    // Half-way down: the valve still shut, the air at 114 °C.
    const drawing = await scene();
    expect(drawn(drawing)).toContain("114 °C");
    expect(drawn(drawing)).toContain(X.drawn.shut);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
