/**
 * The random walk against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the exhibit's three walkers shown whole where the
 * engine leaves them (`engine-cases.json`), the chart of who comes home held
 * back, every equation explained; a walk from the start and to its end; the
 * next seed's walk; a thousand walkers sent out as the engine sends them,
 * letting the chart out; the steps' slider; and a check case's "Set it up".
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import cases from "./simulate/engine-cases.json";
import { walk } from "./simulate/wander";
import { useTried } from "./tried";
import { WanderPage } from "./wander-page";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const W = E.wander;
const P = W.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const fmt = (value: number, digits = 1) => formatNumber(value, digits, "en-GB");

/** What the caption says of a walker standing at `point`, first home at `first`. */
const status = (point: number[], first: number) => {
  const distance = fmt(Math.sqrt(point.reduce((s, x) => s + x * x, 0)));
  return first > 0 ? fill(P.home, { distance, first }) : fill(P.out, { distance });
};

/** The engine's walk of the exhibit in `dimension`. */
const engineWalk = (dimension: number) => {
  const found = cases.wander.walks.find((w) => w.dimension === dimension && w.steps === 1000 && w.seed === 1921);
  expect(found).toBeDefined();
  const last = found!.path.split(";").at(-1)!.split(",").map(Number);
  return { last, first: found!.walk.first_return };
};

/** The engine's crowd of the exhibit in `dimension`. */
const engineCrowd = (dimension: number) => {
  const found = cases.wander.crowds.find((k) => k.dimension === dimension && k.steps === 1000 && k.seed === 1921);
  expect(found).toBeDefined();
  return found!;
};

const ready = () => screen.findByRole("img", { name: W.view.line });

describe("the random walk", () => {
  it("shows the three walkers whole where the engine leaves them and holds back who comes home", async () => {
    renderWithProviders(<WanderPage />);
    await ready();
    for (const d of [1, 2, 3]) {
      const { last, first } = engineWalk(d);
      expect(screen.getAllByText(status(last, first)).length).toBeGreaterThan(0);
    }
    // The town's walker of the seed 1921 is not home again within 1000 steps.
    expect(engineWalk(2).first).toBe(-1);
    expect(screen.getByRole("img", { name: W.view.grid })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view.space })).toBeInTheDocument();
    expect(screen.getByText(E.frame.held)).toBeInTheDocument();
    expect(screen.queryByText(W.crowd.home_space)).not.toBeInTheDocument();
    // Six in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(15);
  });

  it("walks from the door and jumps to the end, and a new walk is the next seed's", async () => {
    renderWithProviders(<WanderPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: P.walk }));
    expect(screen.getAllByText(fill(P.out, { distance: fmt(0) }))).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: P.end }));
    const { last, first } = engineWalk(1);
    expect(screen.getByText(status(last, first))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    const next = walk(3, 1000, 1922);
    expect(screen.getByText(status(next.path[1000], next.first_return))).toBeInTheDocument();
  });

  it("sends a thousand walkers out as the engine does and lets the chart of who comes home out", async () => {
    renderWithProviders(<WanderPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: fill(P.crowd, { walkers: 1000 }) }));
    expect(screen.getByText(W.crowd.home_space)).toBeInTheDocument();
    expect(screen.getByText(fmt(100 * engineCrowd(3).home))).toBeInTheDocument();
    expect(screen.getByText(fmt(engineCrowd(2).rms))).toBeInTheDocument();
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
    // The chart's legend: the exact curves and the crowd's.
    expect(screen.getByText(W.chance.crowd_space)).toBeInTheDocument();
  });

  it("states the chance to stand at home after the steps as set", async () => {
    renderWithProviders(<WanderPage />);
    await ready();
    // A logarithmic track: its far left, position naught, is the fewest steps, 10.
    setSlider(P.steps, "0");
    expect(await screen.findByText(fill(W.figures.title, { steps: 10 }))).toBeInTheDocument();
    expect(screen.getByText(fmt(100 * (252 / 1024), 1))).toBeInTheDocument();
  });

  it("sets the thousand birds up for a check case", async () => {
    renderWithProviders(<WanderPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[4]);
    expect(await screen.findByText(W.crowd.home_space)).toBeInTheDocument();
    expect(screen.getByText(fmt(100 * engineCrowd(3).home))).toBeInTheDocument();
  });
});
