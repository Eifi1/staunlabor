/**
 * The forest fire against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the exhibit's forest of 50 × 50 at 55 %
 * standing unlit, its crossing density and the chart held back, the fire that
 * dies as the engine burns it (`engine-cases.json`), a denser forest whose fire
 * crosses letting the answer out, a new forest and the six-neighbour grid, and
 * a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { ForestPage } from "./forest-page";
import cases from "./simulate/engine-cases.json";
import { plant } from "./simulate/forest";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const F = E.forest;
const P = F.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const caption = (size: number, count: number) => fill(P.caption, { size, count });

/** The engine's fire in the exhibit's forest at `density`. */
const engineFire = (density: number) => {
  const found = cases.forest.fires.find((f) => f.size === 50 && f.seed === 1957 && f.density === density);
  expect(found).toBeDefined();
  return found!.fire;
};

const ready = () => screen.findByRole("img", { name: F.view });

/** Lights the edge and burns the fire out at once. */
function burnOut() {
  fireEvent.click(screen.getByRole("button", { name: P.light }));
  fireEvent.click(screen.getByRole("button", { name: P.out }));
}

describe("the forest fire", () => {
  it("plants the exhibit's forest unlit and holds back where it crosses, every equation explained", async () => {
    renderWithProviders(<ForestPage />);
    await ready();
    expect(screen.getByText(caption(50, engineFire(0.55).trees))).toBeInTheDocument();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    expect(screen.queryByText(F.figures.own)).not.toBeInTheDocument();
    // Held twice: beside the figures and in place of the chart of the crossing chance.
    expect(screen.getAllByText(E.frame.held)).toHaveLength(2);
    // Four in the model, three in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(13);
    showAnswer();
    expect(screen.getByText(F.figures.own)).toBeInTheDocument();
    // The chart's legend: one line per forest size.
    expect(screen.getByText(fill(F.chance.size, { size: 64 }))).toBeInTheDocument();
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
  });

  it("burns the forest as the engine does: at 55 % the fire dies, at 62 % it crosses and the answer is out", async () => {
    renderWithProviders(<ForestPage />);
    await ready();
    const died = engineFire(0.55);
    expect(died.crossed).toBe(false);
    burnOut();
    expect(
      screen.getByText(fill(P.died, { steps: died.steps, share: formatNumber(100 * died.share, 1, "en-GB") })),
    ).toBeInTheDocument();
    expect(screen.queryByText(F.figures.own)).not.toBeInTheDocument();
    setSlider(F.density, "62");
    const crossed = engineFire(0.62);
    expect(await screen.findByText(caption(50, crossed.trees))).toBeInTheDocument();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    burnOut();
    expect(
      screen.getByText(fill(P.crossed, { steps: crossed.steps, share: formatNumber(100 * crossed.share, 1, "en-GB") })),
    ).toBeInTheDocument();
    // A fire that died and one that crossed: the answer is out.
    expect(screen.getByText(F.figures.own)).toBeInTheDocument();
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
  });

  it("plants the next seed's forest, and keeps it on the grid of six neighbours", async () => {
    renderWithProviders(<ForestPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    const count = plant(50, 0.55, 1958).filter(Boolean).length;
    expect(screen.getByText(caption(50, count))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: P.triangular }));
    expect(screen.getByText(caption(50, count))).toBeInTheDocument();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
  });

  it("sets a Hex board of 4 × 4 at one half up for a check case", async () => {
    renderWithProviders(<ForestPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[3]);
    const count = plant(4, 0.5, 1957).filter(Boolean).length;
    expect(await screen.findByText(caption(4, count))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: P.triangular })).toBeChecked();
  });
});
