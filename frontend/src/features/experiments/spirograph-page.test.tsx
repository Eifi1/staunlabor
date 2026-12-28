/**
 * The flower drawn by a cogwheel, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the ring,
 * the chart and the small flowers, every equation explained; the status line on the way and for each kind of closed line; the pairs' buttons;
 * the sliders; the drawing begun again; a check case by "Set it up"; the preview.
 *
 * The page is read as a reader who asked for reduced motion has it, with the wheel at rest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpirographPage, SpirographPreview } from "./spirograph-page";

const X = E.spirograph;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_flower });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pair = (wheel: string, ring: string) => press(fill(P.pair, { wheel, ring }));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(line));
const closed = (petals: string, rounds: string) => fill(P.status.closed, { petals, rounds });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the flower drawn by a cogwheel", () => {
  it("draws the ring, the chart and the small flowers, every equation explained, and says how far it is", async () => {
    renderWithProviders(<SpirographPage />);
    const view = await scene();
    // Two petals are done, so three tips have their number.
    expect(["1", "2", "3"].every((tip) => within(view).queryByText(tip))).toBe(true);
    expect(within(view).queryByText("4")).toBeNull();
    const chart = screen.getByRole("img", { name: X.view_chart });
    expect(chart.textContent).toContain(fill(X.chart.chosen, { wheel: "60", petals: "8" }));
    for (const [wheel, ring, petals] of [
      ["60", "96", "8"],
      ["59", "96", "96"],
      ["60", "97", "97"],
    ])
      expect(screen.getByLabelText(fill(X.view_small, { wheel, ring, petals }))).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(fill(P.status.drawing, { round: "2", rounds: "5", done: "2", petals: "8" }));
  });

  it("draws the rest at once, and shows another pair's flower whole", async () => {
    renderWithProviders(<SpirographPage />);
    await scene();
    press(P.finish);
    says(closed("8", "5"));
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
    pair("59", "96");
    says(closed("96", "59"));
    // So many tips have no numbers.
    expect((await scene()).textContent).toBe("");
    pair("64", "96");
    says(closed("3", "2"));
    pair("60", "97");
    says(closed("97", "60"));
  });

  it("follows the sliders to a flower of one round, an ellipse, a line and a circle", async () => {
    renderWithProviders(<SpirographPage />);
    await scene();
    setSlider(P.wheel_teeth, 24);
    says(fill(P.status.closed_one, { petals: "4" }));
    pair("48", "96");
    says(P.status.ellipse);
    setSlider(P.hole_pct, 100);
    says(P.status.line);
    setSlider(P.hole_pct, 0);
    says(P.status.circle);
    // The chart still counts the petals a hole off the middle would give.
    expect(screen.getByRole("img", { name: X.view_chart }).textContent).toContain(
      fill(X.chart.chosen, { wheel: "48", petals: "2" }),
    );
  });

  it("begins the closed flower again", async () => {
    // No frame comes, so the drawing stays at its start.
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    renderWithProviders(<SpirographPage />);
    await scene();
    press(P.finish);
    press("Start");
    says(fill(P.status.drawing, { round: "1", rounds: "5", done: "0", petals: "8" }));
  });

  it("sets up the table's 105 petals", async () => {
    renderWithProviders(<SpirographPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    says(closed("105", "52"));
  });

  it("previews the flower, no controls", async () => {
    renderWithProviders(<SpirographPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
