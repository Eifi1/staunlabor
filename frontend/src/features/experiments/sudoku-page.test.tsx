/**
 * Seventeen numbers are enough, the page against the engine's defaults (`src/test/experiments.ts`), the search the port's: the drawings and
 * every equation explained; the search step by step to its first guess and its first dead end; the jump to the solution, in every way; a clue
 * taken away and a digit set by hand and by key; a puzzle without a solution and one full; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { leap, newSearch, PUZZLES } from "./simulate/sudoku";
import { SudokuPage, SudokuPreview } from "./sudoku-page";

const X = E.sudoku;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** Without the hard spaces, and without the figure spaces that keep a running number's room. */
const plain = (text: string | null) => (text ?? "").replaceAll(/[\u2007\u202f]/g, "").replaceAll("\u00a0", " ");
/** The kit's tiles have empty status regions of their own, so the page's line is found by its words. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
    plain(fill(line, values)),
  );
const place = (row: number, column: number) => fill(X.place, { row: String(row), column: String(column) });
const board = () => screen.findByRole("group", { name: X.view_board });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** A cell by its row and column, counted from 1 as its name is. */
const cell = (row: number, column: number) =>
  within(screen.getByRole("group", { name: X.view_board })).getByRole("button", {
    name: new RegExp(`^Row ${row}, column ${column}:`),
  });
const pad = (name: string) => within(screen.getByRole("group", { name: P.pad })).getByRole("button", { name });
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("seventeen numbers are enough", () => {
  it("draws the board, the course and the ways, every equation explained", async () => {
    renderWithProviders(<SudokuPage />);
    expect(within(await board()).getAllByRole("button")).toHaveLength(81);
    for (const name of [X.view_trail, X.view_ways]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(S.one, { given: "17" });
    expect(screen.getByText(plain(fill(P.ways_left, { ways: "4.6·10³⁸" })))).toBeInTheDocument();
    const ways = screen.getByRole("img", { name: X.view_ways });
    await waitFor(() => expect(ways).toHaveTextContent("45,267"), { timeout: 60_000 });
    expect(ways).toHaveTextContent("> 100,000");
  }, 180_000);

  it("fills in step by step, guesses, and gets stuck", async () => {
    renderWithProviders(<SudokuPage />);
    await board();
    press(P.solve);
    says(S.start);
    passSeconds(2);
    says(S.guess, { place: place(7, 2), many: "2", digit: "8" });
    expect(cell(7, 2)).toHaveAccessibleName(fill(X.cell.found, { row: "7", column: "2", digit: "8" }));
    passSeconds(15.3);
    says(S.stuck, { place: place(5, 8) });
    expect(screen.getByTestId("dead-end")).toBeInTheDocument();
    passSeconds(0.45);
    says(S.back, { place: place(5, 4), digit: "5" });
    press(PLAY.pause);
    press(P.clues_only);
    says(S.one, { given: "17" });
  }, 180_000);

  it("jumps to the solution, in every way, and says when it has not got there", async () => {
    renderWithProviders(<SudokuPage />);
    await board();
    press(P.finish);
    says(S.solved, { sets: "127", backs: "63" });
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
    choose(X.ways.fewest);
    press(P.finish);
    says(S.solved, { sets: "481", backs: "417" });
    choose(X.ways.turn);
    press(P.finish);
    says(S.long, { sets: "100,000" });
    expect(screen.getByRole("button", { name: P.finish })).toBeEnabled();
  }, 180_000);

  it("counts the solutions anew when a clue goes or comes", async () => {
    renderWithProviders(<SudokuPage />);
    await board();
    expect(pad("4")).toBeDisabled();
    act(() => fireEvent.click(cell(1, 1)));
    press(P.erase);
    says(S.several_few, { given: "16" });
    act(() => fireEvent.click(pad("4")));
    says(S.one, { given: "17" });
    // The solution has a 1 in the second cell; 6 fits there too, and leads nowhere.
    act(() => fireEvent.keyDown(cell(1, 2), { key: "6" }));
    says(S.none, { given: "18" });
    act(() => fireEvent.keyDown(cell(1, 2), { key: "Backspace" }));
    act(() => fireEvent.keyDown(cell(1, 2), { key: "8" }));
    says(S.one, { given: "17" });
    act(() => fireEvent.keyDown(cell(1, 2), { key: "a" }));
    // A digit typed into a cell chooses it: the next Enter lets it go, the one after chooses it again.
    expect(cell(1, 2)).toHaveAttribute("aria-pressed", "true");
    act(() => fireEvent.keyDown(cell(1, 2), { key: "Enter" }));
    expect(cell(1, 2)).toHaveAttribute("aria-pressed", "false");
    act(() => fireEvent.keyDown(cell(1, 2), { key: "Enter" }));
    expect(cell(1, 2)).toHaveAttribute("aria-pressed", "true");
    expect(pad("8")).toBeDisabled();
    expect(pad("7")).toBeEnabled();
  });

  it("tries everything where there is no solution, and starts from an empty square", async () => {
    renderWithProviders(<SudokuPage />);
    await board();
    act(() => fireEvent.keyDown(cell(1, 2), { key: "6" }));
    press(P.finish);
    const { sets } = leap(newSearch({ clues: `46${PUZZLES.hard.slice(2)}`, way: "think" }));
    says(S.none_found, { sets: sets.toLocaleString("en") });
    act(() => fireEvent.click(screen.getByRole("button", { name: X.puzzles.empty })));
    says(S.several_few, { given: "0" });
    act(() => fireEvent.click(screen.getByRole("button", { name: X.puzzles.easy })));
    says(S.one, { given: "32" });
    expect(screen.getByText(P.ways_none)).toBeInTheDocument();
  });

  it("sets up the cases", async () => {
    renderWithProviders(<SudokuPage />);
    await board();
    await setUp(0);
    expect(cell(5, 5)).toHaveAttribute("aria-pressed", "true");
    await setUp(2);
    says(S.solved, { sets: "127", backs: "63" });
    await setUp(3);
    says(S.solved, { sets: "49", backs: "0" });
    await setUp(4);
    expect(
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
        (column) =>
          cell(1, column)
            .getAttribute("aria-label")
            ?.match(/: (\d)/)?.[1],
      ),
    ).toEqual([..."987654321"]);
    await setUp(5);
    says(S.several_few, { given: "16" });
  });

  it("previews the board, without the controls", async () => {
    renderWithProviders(<SudokuPreview paused />);
    expect(await screen.findByRole("img", { name: X.view_board })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
