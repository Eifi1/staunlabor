/**
 * The branching ink against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the seed alone at first, its dimension and its
 * chart held back; a cluster grown to its end as the engine grows it
 * (`engine-cases.json`) letting the answer out; a new seed; a check case's
 * "Set it up" growing the exhibit's cluster at once; the trick's finger width
 * for the measured cell.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { InkPage } from "./ink-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const I = E.ink;
const P = I.play;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);

const ready = () => screen.findByRole("img", { name: I.view });

/** Grows the cluster as set and finishes it at once. */
function growOut() {
  fireEvent.click(screen.getByRole("button", { name: P.grow }));
  fireEvent.click(screen.getByRole("button", { name: P.finish }));
}

describe("the branching ink", () => {
  it("lays the seed alone and holds back its dimension and its chart, every equation explained", async () => {
    renderWithProviders(<InkPage />);
    await ready();
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    expect(screen.queryByText(I.figures.dimension)).not.toBeInTheDocument();
    // Held twice: beside the figures and in place of the chart.
    expect(screen.getAllByText(E.frame.held)).toHaveLength(2);
    // Four in the model, three in how it is computed, one in the trick, five check cases.
    expect(legends()).toHaveLength(13);
    showAnswer();
    expect(screen.getByText(I.figures.dimension)).toBeInTheDocument();
    expect(screen.getByText(I.chart.empty)).toBeInTheDocument();
  });

  it("grows 800 particles as the engine does, and once grown the answer is out", async () => {
    renderWithProviders(<InkPage />);
    await ready();
    setSlider(P.particles, "800");
    const run = cases.ink.runs.find((r) => r.particles === 800 && r.seed === 1981 && r.sticking === 1);
    expect(run).toBeDefined();
    growOut();
    const { walkers, killed } = run!.counts;
    expect(screen.getByText(fill(P.grown, { count: 800, walkers, killed }))).toBeInTheDocument();
    expect(screen.getByText(I.figures.dimension)).toBeInTheDocument();
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
    // The chart's legend: the cluster, DLA's slope and a filled disc's.
    expect(screen.getByText(I.chart.dla)).toBeInTheDocument();
    expect(screen.getByText(I.chart.disc)).toBeInTheDocument();
  });

  it("starts a new seed from the seed alone, the answer still held", async () => {
    renderWithProviders(<InkPage />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    expect(screen.getByText(P.waiting)).toBeInTheDocument();
    expect(screen.getAllByText(E.frame.held)).toHaveLength(2);
  });

  it("grows the exhibit's cluster at once for a check case, as the engine grew it", async () => {
    renderWithProviders(<InkPage />);
    await ready();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // The finger is drawn, not set: four cases set the page up.
    expect(buttons).toHaveLength(4);
    fireEvent.click(buttons[0]);
    // The engine's walkers for 2000 particles from the seed 1981 (test_experiment_ink.py).
    expect(await screen.findByText(fill(P.grown, { count: 2000, walkers: 2885, killed: 886 }))).toBeInTheDocument();
  });

  it("puts the fastest-growing finger of the measured cell at 20.3 mm, splitting at 40.6 mm", async () => {
    renderWithProviders(<InkPage />);
    await ready();
    expect(screen.getByText("20.3")).toBeInTheDocument();
    expect(screen.getByText("40.6")).toBeInTheDocument();
  });
});
