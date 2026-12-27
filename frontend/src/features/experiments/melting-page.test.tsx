/**
 * The melting sheet's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the whole sheet heated until the order is gone and the heater goes off by itself,
 * cooled until it lies in rows again; left alone it takes no heat; the sheet with the hole; the check cases' "Set it up";
 * and the preview.
 *
 * Read for a reader who asked for reduced motion, so the atoms stand still until the button moves them on.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MeltingPage, MeltingPreview } from "./melting-page";

const X = E.melting;
const P = X.play;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The button that goes on by a tenth of a nanosecond, some 10 K for the cold sheet. */
const SKIP = P.skip.replace("{{time}}", "0.1");
const says = (lattice: string, heater: string) => screen.findByText(`${lattice} ${heater}`);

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

describe("the sheet that melts", () => {
  it("draws the sheet and both charts, every equation explained, the lattice whole at 10 K", async () => {
    renderWithProviders(<MeltingPage />);
    await scene();
    for (const name of [X.view_chart, X.view_share]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(await says(P.status.holds, P.status.heating)).toBeInTheDocument();
    expect(sliderText(P.heat)).toMatch(/^2\.0/);
  }, 60_000);

  it("loses its order while the heater goes on, stops by itself, and finds back into rows as it is cooled", async () => {
    renderWithProviders(<MeltingPage />);
    await scene();
    for (let k = 0; k < 5; k++) press(SKIP);
    expect(await says(P.status.partly, P.status.heating)).toBeInTheDocument();
    press(SKIP);
    expect(await says(P.status.gone, P.status.heating)).toBeInTheDocument();
    press(SKIP);
    expect(await says(P.status.gone, P.status.hot)).toBeInTheDocument();
    press(SKIP);
    pick(P.cool);
    for (let k = 0; k < 5; k++) press(SKIP);
    expect(await says(P.status.holds, P.status.cooling)).toBeInTheDocument();
    press(SKIP);
    press(SKIP);
    expect(await says(P.status.holds, P.status.cold)).toBeInTheDocument();
  }, 180_000);

  it("takes the heat from the slider and none when it stands at naught", async () => {
    renderWithProviders(<MeltingPage />);
    await scene();
    setSlider(P.heat, "0");
    expect(await says(P.status.holds, P.status.idle)).toBeInTheDocument();
    setSlider(P.heat, "-4");
    press(SKIP);
    expect(await says(P.status.holds, P.status.cold)).toBeInTheDocument();
  }, 60_000);

  it("starts anew with the hole, and sets the measured layer's case up", async () => {
    renderWithProviders(<MeltingPage />);
    await scene();
    press(SKIP);
    pick(P.hole);
    expect(await says(P.status.holds, P.status.heating)).toBeInTheDocument();
    pick(P.whole);
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(await says(P.status.holds, P.status.heating)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.hole })).toBeChecked();
  }, 60_000);

  it("previews the sheet, no controls", async () => {
    renderWithProviders(<MeltingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
