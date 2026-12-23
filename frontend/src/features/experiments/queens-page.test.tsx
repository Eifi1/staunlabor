/**
 * Eight queens at peace, against a mocked engine whose defaults are the real
 * engine's (`src/test/experiments.ts`), the search and the counting themselves
 * the port's (held to the engine by `simulate.test.ts`): the drawings and every
 * equation explained; queens set by tap and by key, and what the status says at
 * a clash, on a way that leads nowhere, with no square left and when it is
 * solved; the search step by step, its solutions and its end; other boards; the
 * check cases' "Set it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { QueensPage, QueensPreview } from "./queens-page";

const X = E.queens;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const board = () => screen.findByRole("group", { name: X.view_board });
const squares = () => within(screen.getByRole("group", { name: X.view_board })).getAllByRole("button");
/** A square by its row and column, counted from 1 as its name is. */
const square = (row: number, column: number) =>
  within(screen.getByRole("group", { name: X.view_board })).getByRole("button", {
    name: new RegExp(`^Row ${row}, square ${column}:`),
  });
const tap = (row: number, column: number) => act(() => fireEvent.click(square(row, column)));
const queens = () => squares().filter((s) => s.getAttribute("aria-pressed") === "true").length;
const side = (n: number) => {
  const input = screen
    .getAllByLabelText(P.side)
    .find((e) => e.tagName === "INPUT" && e.getAttribute("type") !== "range");
  act(() => fireEvent.change(input!, { target: { value: String(n) } }));
  act(() => fireEvent.blur(input!));
};
const pace = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};
/** The first solution the search finds, row by row. */
const FIRST = [1, 5, 8, 6, 3, 7, 2, 4];

beforeEach(() => mockExperiments());

describe("eight queens at peace", () => {
  it("draws the board, the tree and the trick, every equation explained", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    expect(squares()).toHaveLength(64);
    for (const name of [X.view_tree, X.view_ways, X.view_levels])
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(S.start, { n: 8 }));
    const ways = `${fill(P.count, { n: 8, ways: "4,426,165,368", all: 92 })} ${fill(P.families, { families: 12 })}`;
    expect(screen.getByText(ways)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.clear })).toBeDisabled();
  });

  it("takes queens by tap and by key, tells a clash and takes one away again", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    tap(1, 1);
    expect(square(1, 1)).toHaveAccessibleName(fill(X.square.queen, { row: 1, column: 1 }));
    expect(square(8, 8)).toHaveAccessibleName(fill(X.square.threatened, { row: 8, column: 8 }));
    expect(square(2, 3)).toHaveAccessibleName(fill(X.square.free, { row: 2, column: 3 }));
    expect(status()).toBe(fill(S.going, { missing: 7 }));
    act(() => fireEvent.keyDown(square(8, 8), { key: "Enter" }));
    expect(status()).toBe(S.clash);
    act(() => fireEvent.keyDown(square(1, 8), { key: " " }));
    act(() => fireEvent.keyDown(square(4, 6), { key: "a" }));
    expect(queens()).toBe(3);
    expect(status()).toBe(fill(S.clashes, { pairs: 3 }));
    tap(8, 8);
    tap(1, 8);
    expect(status()).toBe(fill(S.going, { missing: 7 }));
    press(P.clear);
    expect(queens()).toBe(0);
  });

  it("knows a way that leads nowhere, a board without a free square, and a solution", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    [1, 3].forEach((column, row) => tap(row + 1, column));
    expect(status()).toBe(S.lost);
    [5, 2, 4].forEach((column, row) => tap(row + 3, column));
    expect(status()).toBe(fill(S.stuck, { missing: 3 }));
    press(P.clear);
    FIRST.forEach((column, row) => tap(row + 1, column));
    expect(status()).toBe(fill(S.solved, { i: 1, all: 92 }));
  });

  it("searches step by step, waits, and stops when a hand goes in", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    press(P.search);
    expect(status()).toBe(S.begin);
    await waitFor(() => expect(status()).toBe(fill(S.set, { row: 2 })), { timeout: 60_000 });
    pace(P.paces.fast);
    await waitFor(() => expect(status()).toMatch(/taken back/), { timeout: 60_000 });
    press("Pause");
    const there = queens();
    expect(there).toBeGreaterThan(2);
    const free = squares().find((s) => s.getAttribute("aria-pressed") === "false")!;
    act(() => fireEvent.click(free));
    expect(queens()).toBe(there + 1);
    expect(screen.getByRole("button", { name: P.search })).toBeInTheDocument();
  }, 180_000);

  it("jumps from solution to solution, and says when all has been tried", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    const elsewhere = screen.queryAllByText("876").length;
    press(P.next);
    expect(status()).toBe(fill(S.found, { i: 1, all: 92 }));
    FIRST.forEach((column, row) => expect(square(row + 1, column)).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getAllByText("876")).toHaveLength(elsewhere + 1);
    side(4);
    expect(squares()).toHaveLength(16);
    press(P.next);
    press(P.next);
    expect(status()).toBe(fill(S.found, { i: 2, all: 2 }));
    press(P.next);
    expect(status()).toBe(fill(S.done, { all: 2, boards: 17 }));
    press(P.next);
    expect(status()).toBe(fill(S.found, { i: 1, all: 2 }));
  });

  it("has no solution for three queens, by hand or by search", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    side(3);
    tap(1, 1);
    expect(status()).toBe(S.hopeless);
    pace(P.paces.full);
    press(P.search);
    await waitFor(() => expect(status()).toBe(fill(S.none, { boards: 6 })), { timeout: 60_000 });
  }, 180_000);

  it("sets up the cases", async () => {
    renderWithProviders(<QueensPage />);
    await board();
    await setUp(2);
    await waitFor(() => expect(status()).toBe(fill(S.done, { all: 2, boards: 17 })));
    await setUp(4);
    await waitFor(() => expect(status()).toBe(fill(S.done, { all: 92, boards: "2,057" })));
    expect(screen.getAllByText("15,720").length).toBeGreaterThan(0);
    await setUp(5);
    await waitFor(() => expect(status()).toBe(fill(S.found, { i: 1, all: 92 })));
    await setUp(0);
    await waitFor(() => expect(status()).toBe(fill(S.start, { n: 8 })));
  });

  it("previews the board, without the controls", async () => {
    renderWithProviders(<QueensPreview paused />);
    await screen.findByRole("img", { name: X.view_board });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
