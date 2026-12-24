/**
 * The honeycomb's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the comb, the bottom, the bars and the trick, every equation
 * explained; the wall of each shape in the status; bricks, their bend and the way to the
 * hexagon; the bottom's best place; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HoneycombPage, HoneycombPreview } from "./honeycomb-page";
import { useTried } from "./tried";

const M = E.honeycomb;
const S = M.play.status;
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status().some((line) => line?.includes(text))).toBe(true));
const told = (line: string, m: string, more = "") => line.replace("{{m}}", m).replace("{{more}}", more);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const comb = () => screen.findByRole("img", { name: M.view_comb });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // The corners give way at once: what is read here does not wait for a frame.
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

describe("six corners save wax", () => {
  it("draws the comb, the bottom, the bars and the trick, every equation explained, and starts with squares", async () => {
    renderWithProviders(<HoneycombPage />);
    expect(await comb()).toBeInTheDocument();
    for (const name of [M.view_bottom, M.view_bars, M.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(told(S.square, "1.000", "7.5"));
  });

  it("counts the wall of triangles, round cells and hexagons", async () => {
    renderWithProviders(<HoneycombPage />);
    await comb();
    pick(M.play.kind_triangle);
    await says(told(S.triangle, "1.140", "22.5"));
    expect(screen.queryByRole("slider", { name: M.play.rise })).not.toBeInTheDocument();
    pick(M.play.kind_round);
    await says(told(S.round, "1.772", "90.5"));
    expect(screen.queryByTestId("honeycomb-peak")).not.toBeInTheDocument();
    pick(M.play.kind_hexagon);
    await says(told(S.hexagon, "0.931"));
  });

  it("offsets squares like bricks at no cost and bends them", async () => {
    renderWithProviders(<HoneycombPage />);
    await comb();
    pick(M.play.kind_own);
    await says(told(S.bricks, "1.000", "7.5"));
    setSlider(M.play.rise, "1.44");
    await says(told(S.own, "0.933", "0.3"));
    setSlider(M.play.rise, "5");
    await says(S.point.split(":")[0]);
  });

  it("bends a square from its slider, and a wider cell keeps no more bend than its height allows", async () => {
    renderWithProviders(<HoneycombPage />);
    await comb();
    setSlider(M.play.rise, "4");
    expect(screen.getByRole("radio", { name: M.play.kind_own })).toBeChecked();
    setSlider(M.play.width, "9");
    await waitFor(() => expect(sliderText(M.play.rise)).toContain("2.78"));
  });

  it("lets the corners of the squares give way to the hexagon", async () => {
    renderWithProviders(<HoneycombPage />);
    await comb();
    const give = screen.getByRole("button", { name: M.play.give });
    act(() => fireEvent.click(give));
    await says(told(S.hexagon, "0.931"));
    expect(give).toBeDisabled();
  });

  it("sets up the best bend and the best bottom", async () => {
    renderWithProviders(<HoneycombPage />);
    await comb();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await says(told(S.own, "0.933", "0.3"));
    act(() => fireEvent.click(buttons[5]));
    await says(told(S.hexagon, "0.931"));
    expect(sliderText(M.play.raise)).toContain("1.10");
    expect(screen.getByText(M.play.tip_short.replace("{{deg}}", "109.5"))).toBeInTheDocument();
    expect(screen.getByText(M.play.bottom_short.replace("{{mm2}}", "20.4"))).toBeInTheDocument();
  });

  it("previews the comb alone, no controls", async () => {
    renderWithProviders(<HoneycombPreview paused />);
    expect(await comb()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
