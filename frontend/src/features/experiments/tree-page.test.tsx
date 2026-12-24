/**
 * The page on how water gets up a tree against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings and every equation explained; the line
 * that says whether the threads hold, by day, by night, torn and slipped, and at the
 * sliders' ends; the tallest tree the threads bear; the check cases' "Set it up"; and the
 * preview.
 *
 * Read for a reader who asked for reduced motion, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { figures, type Tree } from "./simulate/tree";
import { TreePage, TreePreview } from "./tree-page";

const X = E.tree;
const START: Tree = { height_m: 110, evaporation: 1, soil_bar: 3, tip_um: 5.62, pore_nm: 10 };
const fill = (line: string, words: Record<string, string>) =>
  Object.entries(words).reduce((s, [k, v]) => s.replaceAll(`{{${k}}}`, v), line);
/** The line the page has for this tree. */
const said = (key: keyof typeof X.play.status, change: Partial<Tree> = {}) => {
  const f = figures({ ...START, ...change });
  return fill(X.play.status[key], {
    top: f.top_bar.toFixed(1),
    bears: f.bears_bar.toFixed(1),
    weight: f.weight_bar.toFixed(1),
  });
};
const status = () => screen.getAllByRole("status").map((e) => e.textContent);
const told = (line: string) => waitFor(() => expect(status()).toContain(line));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const drawing = () => screen.findByRole("img", { name: X.view_scene });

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
  vi.restoreAllMocks();
});

describe("how the water gets up the tree", () => {
  it("opens with the redwood at noon, and explains every equation", async () => {
    renderWithProviders(<TreePage />);
    const scene = await drawing();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    // A key no catalogue has would stand on the page as its own name.
    expect(document.body.textContent).not.toMatch(/experiments\.|\btree\.[a-z]/);
    expect(scene.textContent).toContain("18.4 bar");
    expect(scene.textContent).toContain(fill(X.scene.pump, { m: "10" }));
    await told(`${said("pulls")} ${X.play.status.no_pump}`);
    expect(said("pulls")).toContain("18.4 bar");
  });

  it("hangs still by night, still with more than any pump has", async () => {
    renderWithProviders(<TreePage />);
    await drawing();
    press(X.play.night);
    await told(`${said("still", { evaporation: 0 })} ${X.play.status.no_pump}`);
    expect(screen.getByText(X.play.still_note)).toBeInTheDocument();
    press(X.play.noon);
    await told(`${said("pulls")} ${X.play.status.no_pump}`);
  });

  it("does not speak of the pump where a pump would do", async () => {
    renderWithProviders(<TreePage />);
    await drawing();
    const low = { height_m: 5, evaporation: 0, soil_bar: 0 };
    setSlider(X.play.height, 5);
    setSlider(X.play.evaporation, 0);
    setSlider(X.play.soil, 0);
    await told(said("still", low));
  });

  it("grows to the tallest the threads bear, and tears one metre on", async () => {
    renderWithProviders(<TreePage />);
    await drawing();
    press(X.play.to_limit);
    expect(sliderText(X.play.height)).toContain("116");
    await told(`${said("pulls", { height_m: 116 })} ${X.play.status.no_pump}`);
    setSlider(X.play.height, 117);
    await told(said("tears_day", { height_m: 117 }));
  });

  it("tears even by night where the tree is too tall, and slips from wide pores", async () => {
    renderWithProviders(<TreePage />);
    await drawing();
    setSlider(X.play.height, 200);
    press(X.play.night);
    await told(said("tears_night", { height_m: 200, evaporation: 0 }));
    setSlider(X.play.height, 110);
    press(X.play.noon);
    // The track is logarithmic: its input holds the way along it, and past its end is its widest.
    setSlider(X.play.pore, 1000);
    await told(said("slips", { pore_nm: 200 }));
  });

  it("has no tallest tree where not even one metre holds", async () => {
    renderWithProviders(<TreePage />);
    await drawing();
    setSlider(X.play.soil, 15);
    setSlider(X.play.evaporation, 200);
    setSlider(X.play.tip, 3);
    expect(screen.getByText(X.play.no_limit)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.to_limit })).toBeDisabled();
  });

  it("sets up a check case", async () => {
    renderWithProviders(<TreePage />);
    await drawing();
    const cases = screen.getAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(cases[1]));
    await told(said("still", { height_m: 10, evaporation: 0, soil_bar: 0 }));
    act(() => fireEvent.click(cases[4]));
    await told(`${said("pulls", { height_m: 45 })} ${X.play.status.no_pump}`);
  });

  it("shows the scene alone in the overview", async () => {
    renderWithProviders(<TreePreview paused />);
    await drawing();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
