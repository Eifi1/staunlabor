/**
 * The page of the ice cube that sinks, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; the heavy cube sinks, a lighter mixture floats, one in between all but hovers; the glass in which none
 * sinks; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HeavywaterPage, HeavywaterPreview } from "./heavywater-page";

const X = E.heavywater;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The line under the sliders, its spaces plain; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = [S.floats, S.sinks, S.hovers].map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const floats = (under: string) => plain(S.floats.replace("{{under}}", under));
/** Types a share into a slider's field; its name carries the unit. */
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: `${label} (%)` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const scene = () => screen.findByRole("img", { name: X.view_glass });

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

describe("the ice cube that sinks", () => {
  it("draws the glass, the scale and the two steps, every equation explained", async () => {
    renderWithProviders(<HeavywaterPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_scale })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_steps })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(drawing).toHaveTextContent("916.7 kg/m³");
    expect(drawing).toHaveTextContent("1,017.5 kg/m³");
    expect(status()).toBe(plain(S.sinks.replace("{{pull}}", "0.48")));
  });

  it("lets the cube float, all but hover and sink as heavy water is mixed in", async () => {
    renderWithProviders(<HeavywaterPage />);
    await scene();
    type(P.cube, "0");
    expect(status()).toBe(floats("91.7"));
    type(P.cube, "82");
    expect(status()).toBe(floats("99.95"));
    type(P.cube, "82.5");
    expect(status()).toBe(plain(S.hovers));
    type(P.cube, "83");
    expect(status()).toBe(plain(S.sinks.replace("{{pull}}", "0.015")));
  });

  it("says that no cube sinks once the glass itself is heavy enough", async () => {
    renderWithProviders(<HeavywaterPage />);
    await scene();
    type(P.glass, "100");
    expect(status()).toBe(`${floats("92.0")} ${plain(S.never)}`);
  });

  it("sets up the check of the ordinary ice cube", async () => {
    renderWithProviders(<HeavywaterPage />);
    await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(status()).toBe(floats("91.7"));
    expect(screen.getByRole("textbox", { name: `${P.cube} (%)` })).toHaveValue("0.0");
  });

  it("shows only the glass in the preview", async () => {
    renderWithProviders(<HeavywaterPreview paused />);
    expect(await scene()).toHaveTextContent("1,017.5 kg/m³");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
