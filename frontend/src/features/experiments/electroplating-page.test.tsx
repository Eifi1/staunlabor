/**
 * The page of the breath of silver, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; a minute's silver, copper and gold; what a coat is called; the way back to the start; a check case's "Set it
 * up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ElectroplatingPage, ElectroplatingPreview } from "./electroplating-page";

const X = E.electroplating;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The line under the sliders, its spaces plain. */
const status = () => {
  const openings = [S.none, S.coat.split("{{")[0]].map(plain);
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const coat = (um: string, deep: string, called: string) =>
  plain(`${S.coat.replace("{{um}}", um).replace("{{deep}}", deep)} ${called}`);
/** Types a value into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_bath });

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

describe("the breath of silver", () => {
  it("draws the bath, the scale and the disc, every equation explained, the spoon still bare", async () => {
    renderWithProviders(<ElectroplatingPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_layer })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_edge })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(plain(S.none));
    expect(drawing).toHaveTextContent("0.0 min · 0 mg");
  });

  it("lays 67 mg of silver in a minute, 20 of copper and 122 or 41 of gold", async () => {
    renderWithProviders(<ElectroplatingPage />);
    const drawing = await scene();
    type(P.minutes, "min", "1");
    expect(drawing).toHaveTextContent("1.0 min · 67 mg");
    expect(status()).toBe(coat("0.639", "2,500", S.thin));
    pick(`${P.metals.copper} Cu²⁺`);
    expect(drawing).toHaveTextContent("1.0 min · 20 mg");
    expect(status()).toBe(coat("0.221", "970", S.copper));
    pick(`${P.metals.gold1} Au⁺`);
    expect(drawing).toHaveTextContent("1.0 min · 122 mg");
    expect(status()).toBe(coat("0.635", "2,500", S.plate));
    pick(`${P.metals.gold3} Au³⁺`);
    expect(drawing).toHaveTextContent("1.0 min · 41 mg");
  });

  it("names the coat of cutlery, and starts again from the bare spoon", async () => {
    renderWithProviders(<ElectroplatingPage />);
    await scene();
    type(P.minutes, "min", "56");
    expect(status()).toContain(plain(S.cutlery));
    type(P.current, "A", "2");
    expect(status()).toContain(plain(S.thick));
    type(P.area, "cm²", "300");
    expect(status()).toContain(plain(S.thin));
    press("Start again");
    expect(status()).toBe(plain(S.none));
  });

  it("sets up the check of gold that lacks three electrons", async () => {
    renderWithProviders(<ElectroplatingPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[3]));
    expect(drawing).toHaveTextContent("10.0 min · 408 mg");
    expect(screen.getByRole("radio", { name: `${P.metals.gold3} Au³⁺` })).toBeChecked();
  });

  it("shows only the bath in the preview, half an hour on", async () => {
    renderWithProviders(<ElectroplatingPreview paused />);
    expect(await scene()).toHaveTextContent("30.0 min");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
