/**
 * The dice snake against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the exhibit's first row with the paths from
 * dice 1 and 5, met on die 20 as the engine walks them (`engine-cases.json`),
 * the chances and the chart of the row's length held back, more starts
 * ticked, rows thrown until the answer is out, and another die.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SnakePage } from "./snake-page";
import cases from "./simulate/engine-cases.json";
import { path, throwRow } from "./simulate/snake";
import { useTried } from "./tried";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const P = E.snake.play;
// The page formats in the language's tag, `en-GB` for English: "1, 2 and 5".
const list = (items: number[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items.map(String));
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, String(value)), text);
const caption = (row: number, dice: number, count: number) => fill(P.caption, { row, dice, count });

/** The engine's first row of the exhibit: sixty six-sided dice from the seed 1975. */
const exhibitRow = () => {
  const row = cases.snake.rows.find((r) => r.dice === 60 && r.sides === 6 && r.seed === 1975);
  expect(row).toBeDefined();
  return row!;
};

const met = (row: number, starts: number[], meet: number, last: number) =>
  fill(P.status_met, { row, starts: list(starts), meet, last });

describe("the dice snake", () => {
  it("draws the first row with paths from dice 1 and 5, holds back the chance, every equation explained", async () => {
    renderWithProviders(<SnakePage />);
    expect(await screen.findByRole("img", { name: E.snake.view })).toBeInTheDocument();
    const row = exhibitRow();
    // The engine's paths from dice 1 and 5 meet on die 20 and end on die 56.
    expect(row.meetings.find((m) => m.starts.length === 6)?.die).toBe(20);
    const last = row.paths[0].at(-1)!;
    expect(last).toBe(row.paths[4].at(-1));
    expect(screen.getByText(met(1, [1, 5], 20, last))).toBeInTheDocument();
    expect(screen.getByText(caption(1, 60, 6))).toBeInTheDocument();
    expect(screen.queryByText(E.snake.figures.chance)).not.toBeInTheDocument();
    // Held twice: beside the figures and in place of the chart of the row's length.
    expect(screen.getAllByText(E.frame.held)).toHaveLength(2);
    // Four in the model, two in how it is computed, four check cases.
    expect(legends()).toHaveLength(10);
    showAnswer();
    expect(screen.getByText(E.snake.figures.chance)).toBeInTheDocument();
    expect(screen.getByText(fill(E.snake.figures.all, { count: 6 }))).toBeInTheDocument();
  });

  it("ticks more starts, every path still meeting the others on die 20", async () => {
    renderWithProviders(<SnakePage />);
    await screen.findByRole("img", { name: E.snake.view });
    const starts = screen.getByRole("group", { name: P.starts });
    fireEvent.click(within(starts).getByRole("checkbox", { name: "2" }));
    const last = exhibitRow().paths[0].at(-1)!;
    expect(screen.getByText(met(1, [1, 2, 5], 20, last))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: fill(P.all, { count: 6 }) }));
    expect(screen.getByText(met(1, [1, 2, 3, 4, 5, 6], 20, last))).toBeInTheDocument();
    // The last start cannot be taken away.
    for (const die of [1, 2, 3, 4, 5, 6]) fireEvent.click(within(starts).getByRole("checkbox", { name: String(die) }));
    expect(screen.getByText(fill(P.status_one, { row: 1, start: 6, last }))).toBeInTheDocument();
  });

  it("throws the next rows from the next seeds, and lets the answer out after ten", async () => {
    renderWithProviders(<SnakePage />);
    await screen.findByRole("img", { name: E.snake.view });
    fireEvent.click(screen.getByRole("button", { name: P.new }));
    expect(screen.getByText(caption(2, 60, 6))).toBeInTheDocument();
    expect(screen.queryByText(E.snake.figures.chance)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: fill(P.throw, { batch: 10 }) }));
    expect(screen.getByText(caption(12, 60, 6))).toBeInTheDocument();
    expect(screen.getByText(E.snake.figures.chance)).toBeInTheDocument();
    expect(screen.getByText(fill(P.expected, { count: 6 }))).toBeInTheDocument();
    expect(screen.queryByText(E.frame.held)).not.toBeInTheDocument();
  });

  it("takes another die: a four-sided one keeps only the starts on its first four dice", async () => {
    renderWithProviders(<SnakePage />);
    await screen.findByRole("img", { name: E.snake.view });
    fireEvent.click(screen.getByRole("radio", { name: fill(E.snake.change.die_option, { sides: 4 }) }));
    expect(screen.getByText(caption(1, 60, 4))).toBeInTheDocument();
    const faces = throwRow(60, 4, 1975);
    expect(
      screen.getByText(fill(P.status_one, { row: 1, start: 1, last: path(faces, 1).at(-1)! })),
    ).toBeInTheDocument();
  });
});
