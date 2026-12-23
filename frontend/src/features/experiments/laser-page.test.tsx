/**
 * The page of the light between two mirrors against a mocked engine whose answer
 * is the real engine's (`src/test/experiments.ts`): the drawings, every equation
 * explained; the glimmer below the threshold and the beam above it; plain glass,
 * which no pump makes a laser; the pump at naught; the check cases' "Set it up";
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so the box stands until it is
 * started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LaserPage, LaserPreview } from "./laser-page";
import { opened, played, countedBeam } from "./laser-views";

const L = E.laser;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof L.play.status, values: Record<string, string> = {}) => fill(L.play.status[key], values);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const box = () => screen.findByRole("img", { name: L.view_scene });
const excitedIn = (view: HTMLElement) => view.querySelectorAll('circle[r="5"]').length;
const GLIMMER = said("below", { share: "31" });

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

describe("light that makes light", () => {
  it("draws the box, the pump's chart and the jump, every equation explained, a glimmer at first", async () => {
    renderWithProviders(<LaserPage />);
    const view = await box();
    for (const name of [L.view_chart, L.view_modes]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(GLIMMER);
    expect(view.querySelectorAll("circle")).toHaveLength(120);
    expect(excitedIn(view)).toBeGreaterThan(3);
    expect(excitedIn(view)).toBeLessThan(25);
    expect(screen.getByText(L.chart.threshold)).toBeInTheDocument();
  });

  it("pumps past the threshold and back, and starts the box with it", async () => {
    renderWithProviders(<LaserPage />);
    await box();
    press(L.play.strong);
    await waitFor(() => expect(status()).toContain(said("above", { share: "96" })));
    expect(sliderText(L.play.pump)).toMatch(/^1\.00/);
    setSlider(L.play.pump, "0.41");
    await waitFor(() => expect(status()).toContain(said("above", { share: "83" })));
    setSlider(L.play.pump, "0.4");
    await waitFor(() => expect(status()).toContain(said("below", { share: "82" })));
    press(L.play.weak);
    await waitFor(() => expect(status()).toContain(GLIMMER));
  });

  it("makes no laser with plain glass however hard it pumps, and one sooner with a better mirror", async () => {
    renderWithProviders(<LaserPage />);
    await box();
    pick(L.play.mirrors.glass);
    setSlider(L.play.pump, "1.5");
    await waitFor(() => expect(status()).toContain(said("never", { need: "161", all: "120" })));
    expect(screen.getByText(L.chart.none)).toBeInTheDocument();
    pick(L.play.mirrors.good);
    setSlider(L.play.pump, "0.11");
    await waitFor(() => expect(status()).toContain(said("above", { share: "84" })));
    setSlider(L.play.mirror, "79");
    await waitFor(() => expect(screen.getByRole("radio", { name: L.play.mirrors.good })).not.toBeChecked());
  });

  it("says that nothing more comes in with the pump at naught", async () => {
    renderWithProviders(<LaserPage />);
    await box();
    setSlider(L.play.pump, "0");
    await waitFor(() => expect(status()).toContain(said("off")));
  });

  it("sets up the four cases the box can show, and only them", async () => {
    renderWithProviders(<LaserPage />);
    await box();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(L.play.pump)).toMatch(/^1\.50/));
    expect(sliderText(L.play.mirror)).toMatch(/^80\b/);
  });

  it("counts in the box what the equations say, once pumped hard", () => {
    const strong = { pump: 1, mirror: 0.5 };
    const glimmer = opened(1960, { pump: 0.1, mirror: 0.5 });
    expect(countedBeam(glimmer)).toBeLessThan(3);
    const beam = played(glimmer, strong, 9 * 144);
    expect(countedBeam(beam) / 55.2).toBeGreaterThan(0.8);
    expect(countedBeam(beam) / 55.2).toBeLessThan(1.2);
    expect(beam.beam.length).toBeGreaterThan(0);
  });

  it("previews the standing beam, no controls", async () => {
    renderWithProviders(<LaserPreview paused />);
    expect(excitedIn(await box())).toBeGreaterThan(20);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
