/**
 * The page of the three bones in the ear, on the real engine's defaults (`src/test/experiments.ts`): the drawing and every equation
 * explained; the bones taken out; open water behind the window; the matching eardrum and one too large; a check case's "Set it up";
 * and the preview.
 *
 * The motion is turned down in every test, so no clock runs by itself and the bones stand furthest from their rest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EarbonesPage, EarbonesPreview } from "./earbones-page";

const X = E.earbones;
const P = X.play;
const S = P.status;
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's own line; the kit's tiles have empty `status` regions of their own. */
const status = () => {
  const openings = [S.with, S.bare, S.match, S.over].map((text) => plain(text.split("{{")[0]));
  const lines = screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""));
  return lines.find((line) => openings.some((opening) => line.startsWith(opening)));
};
const says = (text: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((said, [key, value]) => said.replace(`{{${key}}}`, value), text));
const fieldOf = (label: string, unit = "") =>
  screen.getByRole("textbox", { name: unit ? `${label} (${unit})` : label });
/** Types into a slider's field; its name carries the unit. */
const type = (label: string, unit: string, value: string) => {
  fireEvent.change(fieldOf(label, unit), { target: { value } });
  fireEvent.blur(fieldOf(label, unit));
};
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_ear });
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

describe("three tiny bones in the ear", () => {
  it("draws the ear, every equation explained, 53 % of the sound going on", async () => {
    renderWithProviders(<EarbonesPage />);
    const drawing = await scene();
    expect(drawn(drawing)).toContain("24.1");
    expect(drawn(drawing)).toContain(X.drawn.stirrup);
    expect(drawn(drawing)).toContain(says(X.drawn.in, { share: "53 %" }));
    expect(screen.getByRole("img", { name: X.view_share })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(says(S.with, { share: "53 %", back: "47 %", better: "20" }));
  });

  it("lets hardly anything in without the bones, and least into water", async () => {
    renderWithProviders(<EarbonesPage />);
    const drawing = await scene();
    pick(P.without);
    expect(status()).toBe(says(S.bare, { share: "2.3 %", back: "97.7 %" }));
    expect(screen.queryByTestId("eardrum")).toBeNull();
    expect(drawn(drawing)).toContain(X.drawn.direct);
    expect(screen.queryByRole("textbox", { name: P.lever })).toBeNull();
    pick(P.water);
    expect(status()).toBe(says(S.bare, { share: "0.11 %", back: "99.89 %" }));
    expect(drawn(drawing)).toContain(X.drawn.water);
    pick(P.with);
    expect(status()).toBe(says(S.with, { share: "3.3 %", back: "96.7 %", better: "24" }));
  });

  it("finds the matching eardrum, and one that is too large", async () => {
    renderWithProviders(<EarbonesPage />);
    await scene();
    type(P.drum, "mm²", "320");
    expect(status()).toBe(says(S.match, { better: "65" }));
    type(P.plate, "mm²", "1");
    type(P.lever, "", "5");
    type(P.drum, "mm²", "400");
    expect(status()).toBe(says(S.over, { share: "2.1 %", back: "97.9 %", better: "11" }));
  });

  it("sets up a check case's ear", async () => {
    renderWithProviders(<EarbonesPage />);
    const drawing = await scene();
    const cases = screen.getAllByRole("button", { name: new RegExp(E.checks.set_up) });
    expect(cases).toHaveLength(6);
    act(() => fireEvent.click(cases[0]));
    expect(status()).toBe(says(S.bare, { share: "0.11 %", back: "99.89 %" }));
    act(() => fireEvent.click(cases[3]));
    expect(fieldOf(P.drum, "mm²")).toHaveValue("64.0");
    expect(drawn(drawing)).toContain("26.0");
  });

  it("shows only the ear in the preview", async () => {
    renderWithProviders(<EarbonesPreview paused />);
    expect(drawn(await scene())).toContain("24.1");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
