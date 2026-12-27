/**
 * The page "The opponent who never loses" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; a move by tap and by key and the page's answer; a game
 * lost and one won once the page draws lots; the values on the squares; the page that begins; the check cases' "Set it up";
 * and the preview. `Math.random` is held, so the page's draws are known.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TictactoePage, TictactoePreview } from "./tictactoe-page";
import { useTried } from "./tried";

const M = E.tictactoe;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line), {
    timeout: 60_000,
  });
const board = () => screen.findByRole("group", { name: M.view_board });
const square = (n: number) => screen.getByRole("button", { name: fill(M.scene.empty, { n: String(n) }) });
const marked = (n: number, mark: "cross" | "nought") =>
  screen.getByRole("img", { name: fill(M.scene[mark], { n: String(n) }) });
const worth = (n: number, value: string) => fill(M.scene.worth, { n: String(n), value });
const tap = (n: number) => act(() => fireEvent.click(square(n)));
const tile = (label: string) => screen.getAllByText(label).map((e) => e.closest(".\\@container")?.textContent ?? "");
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => vi.restoreAllMocks());

describe("the opponent who never loses", () => {
  it("begins with an empty board, draws its views and explains every equation", async () => {
    renderWithProviders(<TictactoePage />);
    await board();
    for (const name of [M.view_chart, M.view_tree]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(S.your_turn, { mark: "×" }));
    for (let n = 1; n <= 9; n++) expect(square(n)).toBeInTheDocument();
    expect(tile(P.games).join()).toContain("255,168");
    expect(tile(P.positions).join()).toContain("549,946");
    expect(tile(P.pruned).join()).toContain("20,866");
    expect(tile(P.different).join()).toContain("5,478");
    expect(tile(P.losses).join()).toContain("77.7");
    // The trick's tree: two of the six answers are cut.
    expect(screen.getAllByTestId("cut")).toHaveLength(2);
    expect(screen.getAllByTestId("met")).toHaveLength(4);
  }, 60_000);

  it("answers a corner with the middle, and shows what it sees before", async () => {
    renderWithProviders(<TictactoePage />);
    await board();
    tap(1);
    expect(marked(1, "cross")).toBeInTheDocument();
    await says(fill(S.page_sees, { games: "27,732", square: "5" }));
    // The page's turn: seven answers lose, the middle draws; no square is the reader's.
    expect(screen.getByRole("img", { name: worth(5, "0") })).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: /value −/ })).toHaveLength(7);
    await says(fill(S.page_took, { square: "5" }));
    expect(marked(5, "nought")).toBeInTheDocument();
    act(() => fireEvent.keyDown(square(9), { key: "Enter" }));
    expect(marked(9, "cross")).toBeInTheDocument();
  }, 180_000);

  it("wins against a reader who overlooks its two in a row, and starts again", async () => {
    renderWithProviders(<TictactoePage />);
    await board();
    const buttons = screen.getAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[4]));
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.open })));
    tap(4);
    await says(S.end.page);
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await says(fill(S.your_turn, { mark: "×" }));
    expect(square(2)).toBeInTheDocument();
  }, 180_000);

  it("draws its move by lot when told to", async () => {
    renderWithProviders(<TictactoePage />);
    await board();
    const field = screen.getByRole("textbox", { name: `${P.mistakes} (%)` });
    act(() => {
      fireEvent.change(field, { target: { value: "100" } });
      fireEvent.blur(field);
    });
    await waitFor(() => expect(tile(P.wins).join()).toContain("58.5"));
    tap(1);
    // Eight empty squares and a draw of a half: the fifth of them.
    await says(fill(S.page_draws, { square: "6" }));
    await says(fill(S.page_drew, { square: "6" }));
  }, 180_000);

  it("lets the page begin", async () => {
    renderWithProviders(<TictactoePage />);
    await board();
    choose(P.firsts.o);
    await says(fill(S.page_sees, { games: "255,168", square: "5" }));
    expect(tile(P.losses).join()).toContain("96.8");
    await says(fill(S.page_took, { square: "5" }));
    expect(marked(5, "cross")).toBeInTheDocument();
  }, 180_000);

  it("sets a check's board up with its values", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<TictactoePage />);
    await board();
    const buttons = screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.your_turn, { mark: "○" }));
    for (const n of [1, 3, 5, 8]) expect(screen.getByRole("button", { name: worth(n, "0") })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /, value 0$/ })).toHaveLength(4);
    act(() => fireEvent.click(buttons[4]));
    expect(tile(P.pruned).join()).toContain("10");
    act(() => fireEvent.click(buttons[5]));
    expect(tile(P.losses).join()).toContain("50.0");
  }, 60_000);

  it("previews a game with the values written on the squares, no controls", async () => {
    renderWithProviders(<TictactoePreview paused />);
    await board();
    expect(marked(1, "cross")).toBeInTheDocument();
    expect(marked(5, "nought")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
