/**
 * The Fermi sea in a metal, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the electrons
 * by energy and in flight, the edge and the trick's chart, every equation explained; every line of the status with a setting that gives
 * it; another metal; "Set it up"; the run held for reduced motion; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FermiseaPage, FermiseaPreview } from "./fermisea-page";

const X = E.fermisea;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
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

describe("the Fermi sea in a metal", () => {
  it("draws the electrons, the edge and the trick, every equation explained", async () => {
    renderWithProviders(<FermiseaPage />);
    const drawing = await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Sixty electrons in the vessel, the same sixty in the metal.
    expect(drawing.querySelectorAll("circle")).toHaveLength(120);
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.sea_warm, { kelvin: "300", mean: "1,180", above: "3.82" });
  });

  it("cools to absolute zero, and the electrons race on", async () => {
    renderWithProviders(<FermiseaPage />);
    await scene();
    press(P.cool);
    expect(sliderText(P.temperature)).toMatch(/^0\b/);
    says(P.status.sea_cold, { mean: "1,180", top: "1,573" });
  });

  it("lets them come to rest without the rule", async () => {
    renderWithProviders(<FermiseaPage />);
    await scene();
    pick(P.rules.none);
    says(P.status.gas_warm, { kelvin: "300", mean: "108" });
    press(P.cool);
    says(P.status.gas_cold);
    setSlider(P.temperature, 900);
    says(P.status.gas_warm, { kelvin: "900", mean: "186" });
    pick(P.rules.exclusion);
    says(P.status.sea_warm, { kelvin: "900", mean: "1,180", above: "11.47" });
  });

  it("takes another metal", async () => {
    renderWithProviders(<FermiseaPage />);
    await scene();
    press(P.cool);
    pick(X.metals.gold);
    says(P.status.sea_cold, { mean: "1,046", top: "1,394" });
  });

  it("sets up beryllium at 0 K from its check case", async () => {
    renderWithProviders(<FermiseaPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: X.metals.beryllium })).toBeChecked();
    says(P.status.sea_cold, { mean: "1,685", top: "2,247" });
  });

  it("previews the electrons in flight, no controls", async () => {
    renderWithProviders(<FermiseaPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
