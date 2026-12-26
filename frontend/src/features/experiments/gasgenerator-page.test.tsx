/**
 * The page of a bag full of gas, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the bag full in time, too late with larger tablets and with today's substance, and never full with too little; a check
 * case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and the drawing stands at 50 ms.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GasgeneratorPage, GasgeneratorPreview } from "./gasgenerator-page";

const X = E.gasgenerator;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The line under the sliders, its spaces plain; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = [S.early, S.late, S.never].map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (text: string, value: string) => plain(text.replace(/{{\w+}}/, value));
const fieldOf = (label: string, unit: string) => screen.getByRole("textbox", { name: `${label} (${unit})` });
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(fieldOf(label, unit), { target: { value } });
  fireEvent.blur(fieldOf(label, unit));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_bag });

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

describe("a bag full of gas", () => {
  it("draws the bag and its charts, every equation explained, the bag full before the driver", async () => {
    renderWithProviders(<GasgeneratorPage />);
    const drawing = await scene();
    expect(drawing).toHaveTextContent("50 ms after the impact");
    expect(drawing).toHaveTextContent("97% of the tablets burnt");
    expect(drawing).toHaveTextContent("bag: 60 L");
    for (const name of [X.view_fill, X.view_size]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(says(S.early, "45.0"));
  });

  it("comes too late with tablets twice the size, and never fills with too few grams", async () => {
    renderWithProviders(<GasgeneratorPage />);
    const drawing = await scene();
    type(P.tablet, "mm", "9");
    expect(status()).toBe(says(S.late, "75.0"));
    expect(drawing).toHaveTextContent("bag: 46 L");
    type(P.tablet, "mm", "4.5");
    type(P.grams, "g", "50");
    expect(status()).toBe(says(S.never, "66.8"));
  });

  it("takes today's substance by its own grams, too late unless the tablets are smaller", async () => {
    renderWithProviders(<GasgeneratorPage />);
    await scene();
    type(P.temp, "°C", "20");
    pick(P.guanidine);
    // Steam is in this gas: no cooler than 100 °C.
    expect(fieldOf(P.grams, "g")).toHaveValue("45");
    expect(fieldOf(P.temp, "°C")).toHaveValue("100");
    type(P.temp, "°C", "150");
    expect(status()).toBe(says(S.late, "82.9"));
    type(P.tablet, "mm", "2");
    expect(status()).toBe(says(S.early, "45.2"));
  });

  it("sets up a check case's generator at its moment", async () => {
    renderWithProviders(<GasgeneratorPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[4]));
    expect(drawing).toHaveTextContent("35 ms after the impact");
    expect(drawing).toHaveTextContent("55% of the tablets burnt");
    act(() => fireEvent.click(cases[1]));
    expect(fieldOf(P.grams, "g")).toHaveValue("173");
    expect(drawing).toHaveTextContent("pressure: 1.30 atm");
  });

  it("shows only the bag in the preview", async () => {
    renderWithProviders(<GasgeneratorPreview paused />);
    expect(await scene()).toHaveTextContent("20 ms after the impact");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
