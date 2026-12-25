/**
 * The page of coffee without caffeine, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; how long the tank takes at 250 bar, with a thinner gas and below the critical pressure; the beans after a
 * day; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { formatSig } from "@/shared/lib/format";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DecafPage, DecafPreview } from "./decaf-page";
import { figures } from "./simulate/decaf";

const X = E.decaf;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The line under the sliders, its spaces plain; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = [S.done, S.slow, S.gas].map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (text: string, hours: string) => plain(text.replace("{{hours}}", hours));
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const scene = () => screen.findByRole("img", { name: X.view_plant });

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

describe("coffee without caffeine", () => {
  it("draws the plant and its charts, every equation explained", async () => {
    renderWithProviders(<DecafPage />);
    const drawing = await scene();
    expect(drawing).toHaveTextContent("85 °C · 250 bar · 637 kg/m³");
    expect(drawing).toHaveTextContent("100.0% of the caffeine");
    for (const name of [X.view_time, X.view_pressure, X.view_wash]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // The readings' chart stands in the folded part: by its label.
    expect(screen.getByLabelText(X.view_dissolve)).toBeInTheDocument();
    // Two in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toBe(says(S.done, "12.7"));
  });

  it("takes far longer with a thinner gas, and hardly gets anywhere below the critical pressure", async () => {
    renderWithProviders(<DecafPage />);
    const drawing = await scene();
    const hours = (pressure_bar: number, flow_kg = 15) => formatSig(figures({ pressure_bar, flow_kg }).goal_h, "en", 2);
    type(P.pressure, "bar", "200");
    expect(status()).toBe(says(S.slow, hours(200)));
    type(P.pressure, "bar", "70");
    expect(status()).toBe(says(S.gas, hours(70)));
    // With the motion turned down the day has passed at once: nearly all is still in the beans.
    expect(drawing).toHaveTextContent("24.0 h");
    expect(drawing).toHaveTextContent("99.3% of the caffeine");
    type(P.pressure, "bar", "250");
    type(P.flow, "kg/h", "30");
    expect(status()).toBe(says(S.done, "6.3"));
  });

  it("sets up a check case's tank after its day", async () => {
    renderWithProviders(<DecafPage />);
    const drawing = await scene();
    type(P.pressure, "bar", "100");
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[0]));
    expect(screen.getByRole("textbox", { name: `${P.pressure} (bar)` })).toHaveValue("250");
    expect(drawing).toHaveTextContent("0.1% of the caffeine");
    expect(drawing).toHaveTextContent("99.9% of the caffeine");
  });

  it("shows only the plant in the preview", async () => {
    renderWithProviders(<DecafPreview paused />);
    expect(await scene()).toHaveTextContent("1.5 h");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
