/**
 * The page of the vacuum cleaner without a bag, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; the grains, the small cyclones, the calm and the gale; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down, so no clock runs by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DustcyclonePage, DustcyclonePreview } from "./dustcyclone-page";

const X = E.dustcyclone;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The line under the sliders, its spaces plain; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = (Object.values(S) as string[]).map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (text: string, values: Record<string, string> = {}) =>
  plain(text.replace(/{{(\w+)}}/g, (_, name: string) => values[name]));
/** Types into a slider's field; its name carries the unit where it has one. */
const type = (label: string, unit: string, value: string) => {
  const field = () => screen.getByRole("textbox", { name: unit ? `${label} (${unit})` : label });
  fireEvent.change(field(), { target: { value } });
  fireEvent.blur(field());
};
const scene = () => screen.findByRole("img", { name: X.view_cyclone });
const written = (drawing: HTMLElement) => plain(drawing.textContent ?? "");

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

describe("the vacuum cleaner without a bag", () => {
  it("starts with one cyclone, its charts drawn and every equation explained", async () => {
    renderWithProviders(<DustcyclonePage />);
    const drawing = await scene();
    expect(written(drawing)).toContain(says(X.drawn.out, { share: "37.6" }));
    expect(written(drawing)).toContain(says(X.drawn.reaches, { turns: "3.6" }));
    expect(written(drawing)).toContain(says(X.drawn.single, { wide: "10.0" }));
    for (const name of [X.view_catch, X.view_rows]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(says(S.works, { caught: "62.4", escaped: "37.6" }));
  });

  it("holds small grains worse, and better again in many small cyclones", async () => {
    renderWithProviders(<DustcyclonePage />);
    const drawing = await scene();
    type(P.grain, "µm", "1");
    expect(status()).toBe(says(S.works, { caught: "15.6", escaped: "84.4" }));
    expect(written(drawing)).toContain(plain(X.drawn.misses));
    type(P.cyclones, "", "12");
    type(P.wide, "cm", "3");
    expect(status()).toBe(says(S.works, { caught: "36.3", escaped: "63.7" }));
    expect(written(drawing)).toContain(says(X.drawn.several, { number: "12", wide: "3.0" }));
    type(P.grain, "µm", "100");
    expect(status()).toBe(says(S.clean));
    expect(written(drawing)).toContain(plain(X.drawn.out_least));
    expect(written(drawing)).toContain(plain(X.drawn.at_once));
  });

  it("says nothing where the air is too slow or too fast for the model", async () => {
    renderWithProviders(<DustcyclonePage />);
    const drawing = await scene();
    const grains = drawing.querySelectorAll("circle").length;
    type(P.wide, "cm", "50");
    expect(status()).toBe(says(S.calm));
    expect(written(drawing)).toContain(plain(X.drawn.no_model));
    expect(drawing.querySelectorAll("circle").length).toBeLessThan(grains - 70);
    type(P.wide, "cm", "3");
    expect(status()).toBe(says(S.gale, { speed: "151" }));
  });

  it("sets up a check case's cyclone", async () => {
    renderWithProviders(<DustcyclonePage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(status()).toBe(says(S.works, { caught: "76.1", escaped: "23.9" }));
    expect(written(drawing)).toContain(says(X.drawn.single, { wide: "45.0" }));
  });

  it("shows only the cyclone in the preview", async () => {
    renderWithProviders(<DustcyclonePreview paused />);
    expect(written(await scene())).toContain(says(X.drawn.single, { wide: "10.0" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
