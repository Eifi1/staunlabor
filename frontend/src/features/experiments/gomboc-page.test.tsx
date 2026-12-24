/**
 * The page of the body that always gets up against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the table, the map and the trick, every
 * equation explained; one resting place at the whole turn and two at half; the flat
 * slice, which has two until its weight is large enough; the check cases' "Set it up"; the
 * head of a shape that is almost a ball; a run from the head to the resting place; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GombocPage, GombocPreview } from "./gomboc-page";
import { beside, lay, roll } from "./gomboc-stance";
import { centreOff, figures, place, type Shape } from "./simulate/gomboc";
import { useTried } from "./tried";

const M = E.gomboc;
const S = M.play.status;
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status().some((line) => line?.includes(text))).toBe(true));
const lows = (line: string, n: number) => line.replace("{{lows}}", String(n));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const table = () => screen.findByRole("img", { name: M.view_body });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Laid down but not rolling: what is read here does not wait for a frame.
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

describe("the body that always gets up", () => {
  it("draws the table, the map and the trick, every equation explained, with one resting place", async () => {
    renderWithProviders(<GombocPage />);
    expect(await table()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_map })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(`${S.body_one} ${S.rolling}`);
  });

  it("has two resting places at nine tenths of a turn", async () => {
    renderWithProviders(<GombocPage />);
    await table();
    setSlider(M.play.turn, "0.9");
    await says(lows(S.body_many, 2));
  });

  it("the flat slice lies on two sides until the weight on its rim is large enough", async () => {
    renderWithProviders(<GombocPage />);
    await table();
    pick(M.play.figure_slice);
    await says(lows(S.slice_many, 2));
    expect(screen.getByRole("img", { name: M.view_rim })).toBeInTheDocument();
    setSlider(M.play.weight, "20");
    await says(lows(S.slice_weighted_many, 2));
    setSlider(M.play.weight, "40");
    await says(S.slice_weighted_one);
    setSlider(M.play.weight, "0");
    setSlider(M.play.oval, "0");
    setSlider(M.play.egg, "0");
    await says(S.anywhere);
  });

  it("sets up the roly-poly toy and the half turn", async () => {
    renderWithProviders(<GombocPage />);
    await table();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(S.slice_weighted_one);
    act(() => fireEvent.click(buttons[4]));
    await says(lows(S.body_many, 2));
  });

  it("rolls off its head even where it is almost a ball", async () => {
    renderWithProviders(<GombocPage />);
    await table();
    setSlider(M.play.turn, "0.5");
    setSlider(M.play.depth, "20");
    act(() => fireEvent.click(screen.getByRole("button", { name: M.play.head })));
    await says(`${lows(S.body_many, 2)} ${S.rolling}`);
  });

  it("rolls from its head to the resting place and lies there", () => {
    const shape: Shape = { figure: "body", oval: 0.1, egg: 0.03, weight: 0, turn: 1, depth: 0.9 };
    const off = centreOff(shape);
    const drop = figures(shape).drop_mm / 50;
    let stance = lay(shape, place(0.03, 0.02), off);
    expect(beside(shape, stance, off)).toBeGreaterThan(0.04);
    stance = roll(shape, stance, off, drop, 12);
    expect(beside(shape, stance, off)).toBeLessThan(0.04);
    expect(stance.at[0]).toBeLessThan(-0.99);
    expect(stance.gone).toBeGreaterThan(50);
  });

  it("previews the body on its table, no controls", async () => {
    renderWithProviders(<GombocPreview paused />);
    expect(await table()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
