/**
 * The tumble dryer page against the engine's defaults (`src/test/experiments.ts`): the wash dry at once for a reader who asked for
 * reduced motion, every equation explained; the four ways to dry; a slower spin; the start, dripping wet; the check cases' "Set it
 * up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TumbledryerPage, TumbledryerPreview } from "./tumbledryer-page";
import { useTried } from "./tried";

const F = E.tumbledryer;
const S = F.play.status;
const NBSP = "\u00a0";
/** A status line with its values. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((said, [key, value]) => said.replaceAll(`{{${key}}}`, value), text);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const size = (id: string, side: "width" | "height") => Number(screen.getByTestId(id).getAttribute(side));

const DONE = {
  spun: `4.29${NBSP}L`,
  spin: `95${NBSP}Wh`,
  dried: `2.50${NBSP}L`,
  dry: `2.62${NBSP}kWh`,
  heat: `1.70${NBSP}kWh`,
  times: "47",
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion: dry from the start, nothing runs.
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
afterEach(() => vi.unstubAllGlobals());

describe("the half litre in the washing", () => {
  it("draws the wash and the chart, every equation explained", async () => {
    renderWithProviders(<TumbledryerPage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Two in the model, three in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(12);
  });

  it("dries with each of the four ways", async () => {
    renderWithProviders(<TumbledryerPage />);
    await scene();
    await waitFor(() => expect(size("dry", "width")).toBeGreaterThan(0));
    await says(line(S.done, DONE));
    // The jug of what was spun out is the fuller, its bar the far shorter.
    expect(size("liquid", "height")).toBeGreaterThan(size("vapour", "height"));
    expect(size("dry", "width") / size("spin", "width")).toBeCloseTo(27.46, 1);
    expect(size("heat", "width")).toBeLessThan(size("dry", "width"));
    choose(F.dryers.heatpump);
    await says(line(S.done, { ...DONE, dry: `816${NBSP}Wh`, times: "15" }));
    expect(size("heat", "width")).toBeGreaterThan(size("dry", "width"));
    choose(F.dryers.vented);
    await says(line(S.done, { ...DONE, dry: `2.48${NBSP}kWh`, times: "44" }));
    choose(F.dryers.line);
    await says(line(S.done_line, DONE));
    expect(size("dry", "width")).toBe(0);
  });

  it("leaves more water after a slower spin", async () => {
    renderWithProviders(<TumbledryerPage />);
    await scene();
    setSlider(F.play.rpm, 1000);
    await says(
      line(S.done, {
        ...DONE,
        spun: `3.79${NBSP}L`,
        spin: `84${NBSP}Wh`,
        dried: `3.00${NBSP}L`,
        dry: `3.15${NBSP}kWh`,
      }),
    );
    // The dearest way fills the scale.
    expect(size("dry", "width")).toBeCloseTo(328, 6);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TumbledryerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await says(line(S.done, { ...DONE, dry: `816${NBSP}Wh`, times: "15" }));
  });

  it("previews the wash, dripping wet at first, no controls", async () => {
    renderWithProviders(<TumbledryerPreview paused />);
    expect(await scene()).toHaveTextContent(F.scene.wet);
    expect(size("spin", "width")).toBe(0);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
