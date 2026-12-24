/**
 * The page of light knocking electrons out against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the drawings, every equation
 * explained; the bright red lamp that frees nothing, the weak ultraviolet one that
 * does; the braking voltage; the metals; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until Start
 * is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PhotoeffectPage, PhotoeffectPreview } from "./photoeffect-page";

const X = E.photoeffect;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("eV"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const tubeView = () => screen.findByRole("img", { name: X.view_scene });
const wavesIn = (view: HTMLElement) => view.querySelectorAll("path[transform]").length;
const electronsIn = (view: HTMLElement) => view.querySelectorAll('circle[r="4.2"]').length;
const RED_ON_ZINC = said("none", { quantum: "1.91", work: "4.30" });
const UV_ON_ZINC = said("enough", { quantum: "4.89", over: "0.59" });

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

describe("light knocks electrons out", () => {
  it("draws the tube, the energies, the current and Millikan's line, every equation explained, red at first", async () => {
    renderWithProviders(<PhotoeffectPage />);
    const view = await tubeView();
    for (const name of [X.view_energy, X.view_current, X.view_millikan]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(RED_ON_ZINC);
    expect(screen.getByText(X.chart.nothing)).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.light, { nm: "650.0" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.current, { i: "0 pA" }))).toBeInTheDocument();
    expect(wavesIn(view)).toBeGreaterThan(5);
    expect(electronsIn(view)).toBe(0);
  });

  it("frees electrons with the weak ultraviolet lamp, and none with the red one again", async () => {
    renderWithProviders(<PhotoeffectPage />);
    const view = await tubeView();
    press(X.play.uv);
    await waitFor(() => expect(status()).toBe(`${UV_ON_ZINC} ${said("arrive")}`));
    expect(screen.getByText(fill(X.scene.unseen, { nm: "253.7" }))).toBeInTheDocument();
    expect(screen.getByText(fill(X.scene.current, { i: "70.5 pA" }))).toBeInTheDocument();
    expect(electronsIn(view)).toBeGreaterThan(0);
    press(X.play.red);
    await waitFor(() => expect(status()).toBe(RED_ON_ZINC));
    expect(electronsIn(view)).toBe(0);
  });

  it("turns every electron back from the stopping voltage on, however much light there is", async () => {
    renderWithProviders(<PhotoeffectPage />);
    await tubeView();
    press(X.play.uv);
    setSlider(X.play.brake, "0.58");
    await waitFor(() => expect(status()).toBe(`${UV_ON_ZINC} ${said("arrive")}`));
    setSlider(X.play.brake, "0.59");
    await waitFor(() => expect(status()).toBe(`${UV_ON_ZINC} ${said("turned")}`));
    setSlider(X.play.power, "100");
    await waitFor(() => expect(sliderText(X.play.power)).toMatch(/^100\b/));
    expect(status()).toBe(`${UV_ON_ZINC} ${said("turned")}`);
  });

  it("changes the metal, and shows more digits close to its edge", async () => {
    renderWithProviders(<PhotoeffectPage />);
    await tubeView();
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.metals.caesium })));
    await waitFor(() => expect(sliderText(X.play.work)).toMatch(/^2\.10\b/));
    setSlider(X.play.colour, "590.4");
    await waitFor(() => expect(status()).toBe(said("edge", { work: "2.1000" })));
    setSlider(X.play.colour, "591");
    await waitFor(() => expect(status()).toBe(said("none", { quantum: "2.0979", work: "2.1000" })));
    setSlider(X.play.colour, "589");
    await waitFor(() => expect(status()).toContain(said("enough", { quantum: "2.1050", over: "0.0050" })));
    setSlider(X.play.work, "1.9");
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.metals.caesium })).not.toBeChecked());
  });

  it("sets up the check cases: Millikan's sodium, the weak lamp on zinc", async () => {
    renderWithProviders(<PhotoeffectPage />);
    await tubeView();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.work)).toMatch(/^1\.82\b/));
    expect(sliderText(X.play.colour)).toMatch(/^253\.5\b/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(`${UV_ON_ZINC} ${said("arrive")}`));
  });

  it("previews the ultraviolet lamp at work, no controls", async () => {
    renderWithProviders(<PhotoeffectPreview paused />);
    expect(electronsIn(await tubeView())).toBeGreaterThan(0);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
