/**
 * The flour's page against the engine's defaults (`src/test/experiments.ts`): the two drawings, every
 * equation explained; fine and coarse grains; charcoal only from a millimetre up; the check cases' "Set it
 * up"; the run to its end; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SurfacePage, SurfacePreview } from "./surface-page";
import { useTried } from "./tried";

const F = E.surface;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const scene = () => screen.findByRole("img", { name: F.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Whoever wants no motion: what is read here does not wait for a frame. */
function stillness() {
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
}

describe("the flour that goes up in a flash", () => {
  it("draws the flour and the chart, every equation explained, unlit for whoever wants no motion", async () => {
    stillness();
    renderWithProviders(<SurfacePage />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.hardly, { grain: "2.5 ms", ball: "3.2 h" }));
    expect(screen.getByTestId("clock")).toHaveTextContent(fill(F.scene.clock, { time: "0 ms" }));
    expect(screen.getByTestId("grains").childElementCount).toBe(220);
  });

  it("lets the ball catch up when the grains are coarse, and then knows the charcoal's time", async () => {
    stillness();
    renderWithProviders(<SurfacePage />);
    await scene();
    expect(screen.getByText(F.play.too_small)).toBeInTheDocument();
    setSlider(F.play.grain, "50");
    await says(fill(S.left, { grain: "42 min", ball: "3.2 h", left: "70" }));
    expect(screen.queryByText(F.play.too_small)).not.toBeInTheDocument();
    expect(screen.getByTestId("grains").childElementCount).toBe(10);
  });

  it("sets up the check cases", async () => {
    stillness();
    renderWithProviders(<SurfacePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(F.play.grain)).toMatch(/^8\.00/));
    await says(fill(S.left, { grain: "64 s", ball: "3.2 h", left: "99.2" }));
  });

  it("burns the grains first and the ball after them", async () => {
    renderWithProviders(<SurfacePage />);
    await scene();
    await waitFor(() => expect(screen.getByTestId("grains")).toBeEmptyDOMElement(), { timeout: 60_000 });
    await waitFor(() => expect(screen.getAllByText(F.scene.gone)).toHaveLength(2), { timeout: 60_000 });
  }, 180_000);

  it("previews the flour, no controls", async () => {
    renderWithProviders(<SurfacePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
