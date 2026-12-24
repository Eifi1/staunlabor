/**
 * The petrol engine's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the torque and the trick's
 * drawing, every equation explained; the heat's two shares and the speed's
 * ends; a flywheel too light, which stops the engine; six cylinders; the crank
 * by hand; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the crank stands
 * until told to run, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EnginePage, EnginePreview } from "./engine-page";
import { useTried } from "./tried";

const M = E.engine;
const S = M.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const HEAT = fill(S.heat, { heat: "516", work: "311", lost: "205" });
const turns = (slowest: string, fastest: string) => fill(S.turns, { slowest, fastest });
/** The play's line under the sliders: what becomes of the heat, and how evenly the engine turns. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes(" J "))?.textContent;
const scene = () => screen.findByRole("img", { name: M.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the petrol engine", () => {
  it("draws the cylinder, the torque and the trick, every equation explained", async () => {
    renderWithProviders(<EnginePage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(`${HEAT} ${turns("837", "1,163")}`);
  });

  it("stops with a flywheel of one kilo, and runs again with six cylinders", async () => {
    renderWithProviders(<EnginePage />);
    await scene();
    setSlider(M.play.wheel, 1);
    await waitFor(() => expect(status()).toBe(`${S.stops} ${HEAT}`));
    act(() => fireEvent.click(screen.getByRole("radio", { name: "6" })));
    await waitFor(() => expect(status()).not.toContain(S.stops));
    setSlider(M.play.wheel, 10);
    await waitFor(() => expect(status()).toBe(`${HEAT} ${turns("929", "1,071")}`));
  });

  it("turns by hand from stroke to stroke: burnt at the top, cooler as the valve opens", async () => {
    renderWithProviders(<EnginePage />);
    const drawing = await scene();
    setSlider(M.play.crank, 360);
    await waitFor(() => expect(drawing).toHaveTextContent("1,596 °C"));
    expect(drawing).toHaveTextContent("62.3 bar");
    setSlider(M.play.crank, 539);
    await waitFor(() => expect(drawing).toHaveTextContent("471 °C"));
    // With a valve open the gas is at the air's pressure, its temperature not told.
    setSlider(M.play.crank, 600);
    await waitFor(() => expect(drawing).toHaveTextContent("1.0 bar"));
    expect(drawing).not.toHaveTextContent("°C");
  });

  it("sets up the exhaust still hot and the quarter turn", async () => {
    renderWithProviders(<EnginePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]!));
    await waitFor(() => expect(sliderText(M.play.crank)).toMatch(/^539/));
    expect(sliderText(M.play.ratio)).toMatch(/^8\.0/);
    act(() => fireEvent.click(buttons[3]!));
    await waitFor(() => expect(sliderText(M.play.crank)).toMatch(/^90/));
    expect(sliderText(M.play.ratio)).toMatch(/^10\.0/);
  });

  it("previews one cylinder at work, no controls", async () => {
    renderWithProviders(<EnginePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
