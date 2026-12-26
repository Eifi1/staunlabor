/**
 * The page of the chimney that catches the smoke, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every
 * equation explained; the switch, the middling grains, too little and too much voltage; a check case's "Set it up"; the motion after
 * the switch; and the preview.
 *
 * The motion is turned down unless a test turns it up, so no clock runs by itself and the lane stands as it stays.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SmokefilterPage, SmokefilterPreview } from "./smokefilter-page";

const X = E.smokefilter;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The line under the sliders, its spaces plain; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = Object.values(S as Record<string, string>).map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (text: string, values: Record<string, string> = {}) =>
  plain(text.replace(/{{(\w+)}}/g, (_, name: string) => values[name]));
const fieldOf = (label: string, unit: string) => screen.getByRole("textbox", { name: `${label} (${unit})` });
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(fieldOf(label, unit), { target: { value } });
  fireEvent.blur(fieldOf(label, unit));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_lane });
const written = (drawing: HTMLElement) => plain(drawing.textContent ?? "");

const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the chimney that catches the smoke", () => {
  it("starts switched off, all the smoke going out, its charts drawn and every equation explained", async () => {
    renderWithProviders(<SmokefilterPage />);
    const drawing = await scene();
    expect(written(drawing)).toContain(says(X.drawn.out, { share: "100.0" }));
    expect(written(drawing)).toContain(plain(X.drawn.wires_off));
    for (const name of [X.view_left, X.view_size]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(says(S.off));
  });

  it("catches nearly all of it once switched on, and least of the middling grains", async () => {
    renderWithProviders(<SmokefilterPage />);
    const drawing = await scene();
    const smoky = drawing.querySelectorAll("circle").length;
    pick(P.power_on);
    expect(status()).toBe(says(S.works, { caught: "97.8", escaped: "2.2" }));
    expect(written(drawing)).toContain(says(X.drawn.out, { share: "2.2" }));
    // Grains gone from the lane, for all that the seven wires glow now.
    expect(drawing.querySelectorAll("circle").length).toBeLessThan(smoky - 40);
    type(P.grain, "µm", "0.29");
    expect(status()).toBe(says(S.works, { caught: "74.1", escaped: "25.9" }));
    type(P.grain, "µm", "0.1");
    expect(status()).toBe(says(S.works, { caught: "81.2", escaped: "18.8" }));
    type(P.grain, "µm", "10");
    expect(status()).toBe(says(S.clean));
    expect(written(drawing)).toContain(plain(X.drawn.out_least));
  });

  it("catches nothing below the voltage at which the wires give off ions, nor above the sparks", async () => {
    renderWithProviders(<SmokefilterPage />);
    const drawing = await scene();
    pick(P.power_on);
    type(P.voltage, "kV", "13");
    expect(status()).toBe(says(S.weak, { kv: "13.8" }));
    expect(written(drawing)).toContain(says(X.drawn.out, { share: "100.0" }));
    type(P.voltage, "kV", "36");
    expect(status()).toBe(says(S.sparks, { kv: "35.0" }));
    pick(P.power_off);
    expect(status()).toBe(says(S.off));
  });

  it("sets up a check case's lane, switched on", async () => {
    renderWithProviders(<SmokefilterPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[5]));
    expect(fieldOf(P.voltage, "kV")).toHaveValue("35");
    expect(written(drawing)).toContain(says(X.drawn.wires, { kv: "35" }));
    expect(status()).toBe(says(S.works, { caught: "84.8", escaped: "15.2" }));
  });

  it("lets the old smoke out first where the drawing moves", async () => {
    motion(false);
    renderWithProviders(<SmokefilterPage />);
    const drawing = await scene();
    pick(P.power_on);
    expect(written(drawing)).toContain(says(X.drawn.out, { share: "100.0" }));
    expect(status()).toBe(says(S.works, { caught: "97.8", escaped: "2.2" }));
  });

  it("shows only the lane and its chimney in the preview, switched on", async () => {
    renderWithProviders(<SmokefilterPreview paused />);
    expect(written(await scene())).toContain(says(X.drawn.wires, { kv: "30" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
