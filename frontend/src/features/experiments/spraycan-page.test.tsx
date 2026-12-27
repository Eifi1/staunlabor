/**
 * The page of a spray can growing cold, on the real engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the can below 0 °C after half a minute, a fuller one not, butane at its boiling point; liquid let out, and all of it
 * gone; a check case's "Set it up"; and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and the drawing stands at 30 s.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpraycanPage, SpraycanPreview } from "./spraycan-page";

const X = E.spraycan;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const one = (value: number) => formatNumber(value, 1, "en");
/** Whether one of the page's lines says this; the kit's tiles have empty `status` regions of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
const says = (text: string, values: Record<string, string> = {}) =>
  plain(Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{{${key}}}`, value), text));
const fieldOf = (label: string, unit: string) => screen.getByRole("textbox", { name: `${label} (${unit})` });
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(fieldOf(label, unit), { target: { value } });
  fireEvent.blur(fieldOf(label, unit));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_can });
const drawn = (element: HTMLElement) => plain(element.textContent ?? "");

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

describe("a spray can growing cold", () => {
  it("draws the can and its charts, every equation explained, below 0 °C after half a minute", async () => {
    renderWithProviders(<SpraycanPage />);
    const drawing = await scene();
    expect(drawn(drawing)).toContain("after 30 s");
    expect(drawn(drawing)).toContain("pressure: 1.30 bar");
    expect(drawn(drawing)).toContain("sprayed: 19.6 g");
    for (const name of [X.view_cooling, X.view_filling]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(lines()).toContain(says(S.frost, { value: one(-5.2) }));
  });

  it("stays above 0 °C with a full can, and stops at butane's boiling point", async () => {
    renderWithProviders(<SpraycanPage />);
    await scene();
    type(P.fill, "g", "250");
    expect(lines()).toContain(says(S.colder, { value: "6.2", drop: "13.8" }));
    type(P.fill, "g", "30");
    pick(P.butane);
    expect(lines()).toContain(says(S.floor, { boiling: one(-0.5) }));
  });

  it("hardly cools while liquid leaves, and stops once it is all gone", async () => {
    renderWithProviders(<SpraycanPage />);
    const drawing = await scene();
    pick(P.liquid);
    expect(lines()).toContain(says(S.liquid, { drop: "0.5" }));
    type(P.fill, "g", "30");
    type(P.flow, "g/s", "1.5");
    type(P.room, "°C", "30");
    expect(lines()).toContain(says(S.dry, { at: "13.5", value: "28.7" }));
    expect(drawn(drawing)).toContain("sprayed: 24.");
  });

  it("sets up a check case's can at its moment", async () => {
    renderWithProviders(<SpraycanPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    act(() => fireEvent.click(cases[1]));
    expect(lines()).toContain(says(S.shut));
    expect(drawn(drawing)).toContain("pressure: 3.12 bar");
    act(() => fireEvent.click(cases[4]));
    expect(fieldOf(P.fill, "g")).toHaveValue("250");
    expect(drawn(drawing)).toContain("after 10 s");
    expect(lines()).toContain(says(S.liquid, { drop: "0.1" }));
  });

  it("shows only the can in the preview", async () => {
    renderWithProviders(<SpraycanPreview paused />);
    expect(drawn(await scene())).toContain("after 0 s");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
