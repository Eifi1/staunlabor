/**
 * The page of the trousers that turn blue in the air, on the real engine's defaults (`src/test/experiments.ts`): the drawings
 * and every equation explained; the finished trousers and the way back to the start; too short an air and long
 * baths; the white under the wear; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IndigoPage, IndigoPreview } from "./indigo-page";

const X = E.indigo;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** The line under the sliders, its spaces plain. */
const status = () => {
  const openings = [S.dip, S.air, S.blue, S.done].map((line) => plain(line).split("{{")[0]);
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
/** Types a value into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_vat });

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

describe("the trousers that turn blue in the air", () => {
  it("draws the vat, the thread and the chart, every equation explained, the trousers in the vat", async () => {
    renderWithProviders(<IndigoPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_yarn })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(plain(S.dip));
    expect(drawing).toHaveTextContent(fill(X.scene.round, { which: "1", of: "8" }));
  });

  it("finishes eight dips with 10.9 g of indigo, and starts again", async () => {
    renderWithProviders(<IndigoPage />);
    const drawing = await scene();
    press(P.finish);
    expect(status()).toBe(fill(S.done, { dye: "10.9", light: "32" }));
    expect(drawing).toHaveTextContent(fill(X.scene.round, { which: "8", of: "8" }));
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
    press("Start again");
    expect(status()).toBe(plain(S.dip));
  });

  it("washes out what too short an air leaves yellow, and dissolves blue in long baths", async () => {
    renderWithProviders(<IndigoPage />);
    await scene();
    press(P.finish);
    type(P.air, "s", "10");
    expect(status()).toContain(fill(S.short, { pc: "52" }));
    type(P.air, "s", "60");
    type(P.dip, "s", "1800");
    expect(status()).toContain(fill(S.lost, { pc: "72" }));
    expect(status()).not.toContain(fill(S.short, { pc: "52" }));
  });

  it("shows white once more is worn off than is dyed, and none on a thread dyed right through", async () => {
    renderWithProviders(<IndigoPage />);
    await scene();
    const white = plain(S.bare).split("{{")[0];
    type(P.wear, "µm", "100");
    expect(status()).toBe(fill(S.done, { dye: "10.9", light: "32" }));
    type(P.wear, "µm", "110");
    expect(status()).toContain(fill(S.bare, { pc: "22" }));
    type(P.ring, "µm", "200");
    expect(status()).not.toContain(white);
  });

  it("sets up the check of the four long baths", async () => {
    renderWithProviders(<IndigoPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[0]));
    expect(drawing).toHaveTextContent(fill(X.scene.round, { which: "4", of: "4" }));
    expect(status()).toContain(fill(S.lost, { pc: "72" }));
  });

  it("shows only the trousers in the preview, from the third dip on", async () => {
    renderWithProviders(<IndigoPreview paused />);
    expect(await scene()).toHaveTextContent(fill(X.scene.round, { which: "3", of: "8" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
