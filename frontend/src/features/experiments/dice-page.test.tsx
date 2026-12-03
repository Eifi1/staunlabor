/**
 * Efron's dice against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): A against the die that beats it, waiting, the
 * chance and the table of every pair held back, games rolled as the engine
 * rolls them from the same seed (`engine-cases.json`), a die chosen for the
 * opponent, a new run, and the table with two dice each.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { DicePage } from "./dice-page";
import cases from "./simulate/engine-cases.json";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const P = E.dice.play;
const roll = (count: number) =>
  (count === 1 ? P.roll_one : P.roll_other).replace("{{batch}}", formatNumber(count, 0, "en"));
const caption = (run: number) => P.caption.replace("{{run}}", String(run)).replace("{{strip}}", "30");
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);

/** The engine's run of the exhibit's die against its counter from the seed 1970. */
const exhibitRun = () => {
  const run = cases.dice.runs.find((r) => r.first === "A" && r.second === "D" && r.seed === 1970);
  expect(run).toBeDefined();
  return run!.duel;
};

const status = (games: number) => {
  const run = exhibitRun();
  const them = run.won[games - 1];
  return fill(P.status, {
    game: games,
    mine: run.first[games - 1],
    theirs: run.second[games - 1],
    you: games - them,
    them,
  });
};

describe("Efron's dice", () => {
  it("puts A against D, the die that beats it, holds back the chance and every pair, every equation explained", async () => {
    renderWithProviders(<DicePage />);
    expect(await screen.findByRole("img", { name: E.dice.view })).toBeInTheDocument();
    expect(screen.getByText(fill(P.waiting, { die: "A", against: "D" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.counter, { die: "A", against: "D" }))).toBeInTheDocument();
    expect(screen.getByText(caption(1))).toBeInTheDocument();
    expect(screen.queryByText(E.dice.figures.expected)).not.toBeInTheDocument();
    expect(screen.queryByRole("table", { name: E.dice.pairs.table })).not.toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    showAnswer();
    expect(screen.getByText(E.dice.figures.expected)).toBeInTheDocument();
    expect(screen.getByRole("table", { name: E.dice.pairs.table })).toBeInTheDocument();
  });

  it("rolls the engine's games one press at a time, and lets the answer out after thirty", async () => {
    renderWithProviders(<DicePage />);
    await screen.findByRole("img", { name: E.dice.view });
    fireEvent.click(screen.getByRole("button", { name: roll(1) }));
    // The first game is the reader's: A's 4 against D's 1.
    expect(screen.getByText(status(1))).toBeInTheDocument();
    expect(exhibitRun().won[0]).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: roll(10) }));
    expect(screen.getByText(status(11))).toBeInTheDocument();
    expect(screen.queryByText(E.dice.figures.expected)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: roll(100) }));
    expect(screen.getByText(status(111))).toBeInTheDocument();
    expect(screen.getByText(E.dice.figures.expected)).toBeInTheDocument();
    expect(screen.getByText(P.expected)).toBeInTheDocument();
  });

  it("plays a die the reader gives the opponent, starts over, and a new run takes the next seed", async () => {
    renderWithProviders(<DicePage />);
    await screen.findByRole("img", { name: E.dice.view });
    fireEvent.click(screen.getByRole("button", { name: roll(10) }));
    const theirs = screen.getByRole("radiogroup", { name: P.theirs });
    fireEvent.click(within(theirs).getByRole("radio", { name: "C" }));
    expect(screen.getByText(fill(P.chosen, { die: "A", against: "C", best: "D" }))).toBeInTheDocument();
    expect(screen.getByText(fill(P.waiting, { die: "A", against: "C" }))).toBeInTheDocument();
    const yours = screen.getByRole("radiogroup", { name: P.yours });
    fireEvent.click(within(yours).getByRole("radio", { name: "B" }));
    // A new die of the reader's: the opponent takes its counter again.
    expect(screen.getByText(fill(P.counter, { die: "B", against: "A" }))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    expect(screen.getByText(caption(2))).toBeInTheDocument();
  });

  it("counts every pair from the faces, with one die each and with two", async () => {
    renderWithProviders(<DicePage />);
    await screen.findByRole("img", { name: E.dice.view });
    showAnswer();
    const table = screen.getByRole("table", { name: E.dice.pairs.table });
    // The circle at two thirds, C over A at 5/9, B and D even.
    expect(within(table).getAllByText("2/3")).toHaveLength(4);
    expect(within(table).getAllByText("1/3")).toHaveLength(4);
    expect(within(table).getByText("5/9")).toBeInTheDocument();
    expect(within(table).getByText("4/9")).toBeInTheDocument();
    expect(within(table).getAllByText("1/2")).toHaveLength(2);
    expect(screen.getByText(E.dice.pairs.level_one)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: E.dice.pairs.two }));
    expect(within(table).getByText("11/27")).toBeInTheDocument();
    expect(within(table).getByText("16/81")).toBeInTheDocument();
    expect(within(table).getAllByText("1/4")).toHaveLength(2);
    expect(screen.getByText(fill(E.dice.pairs.level_two, { ac: "32/81", bd: "1/2" }))).toBeInTheDocument();
  });
});
