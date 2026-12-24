/**
 * Beside the queens' board: the status, the pace of the search, the board's
 * size and the figures.
 *
 * Apart from `queens-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { queensOn, type Setup } from "./queens-state";
import {
  clashes,
  completions,
  forms,
  free,
  LEAST_SIDE,
  levels,
  MOST_SIDE,
  placements,
  solutions,
  stands,
  type Search,
} from "./simulate/queens";

/** What can be said of a board of this size without a queen on it. */
function useBoard(n: number) {
  return useMemo(
    () => ({
      solved: solutions(n).map((queens) => queens.join()),
      families: forms(n).length,
      boards: levels(n).reduce((sum, count) => sum + count, 0),
      anywhere: placements(n).anywhere,
    }),
    [n],
  );
}
type Board = ReturnType<typeof useBoard>;

const useSay = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  return (key: string, numbers: Record<string, number> = {}) =>
    t(
      `experiments.queens.play.${key}`,
      Object.fromEntries(Object.entries(numbers).map(([name, value]) => [name, formatNumber(value, 0, locale)])),
    );
};
type Say = ReturnType<typeof useSay>;

/** What the search has just done, or how it ended. */
function searchStatus(say: Say, search: Search, all: number): string {
  if (search.done)
    return all ? say("status.done", { all, boards: search.boards }) : say("status.none", { boards: search.boards });
  if (stands(search)) return say("status.found", { i: search.found, all });
  const row = search.queens.length;
  if (search.column) return say("status.back", { row: row + 1 });
  return row ? say("status.set", { row }) : say("status.begin");
}

/** What the queens put down by hand have come to: clashes first, then whether it is solved or lost. */
function handStatus(say: Say, { n, squares }: Setup, board: Board, possible: number): string {
  if (!squares.length) return say("status.start", { n });
  const pairs = clashes(n, squares).length;
  if (pairs) return say(pairs === 1 ? "status.clash" : "status.clashes", { pairs });
  if (squares.length === n) {
    const queens = squares.map((s) => s % n).join();
    return say("status.solved", { i: board.solved.indexOf(queens) + 1, all: board.solved.length });
  }
  if (!board.solved.length) return say("status.hopeless");
  const missing = n - squares.length;
  if (possible) return say("status.going", { missing });
  return free(n, squares).length ? say("status.lost") : say("status.stuck", { missing });
}

export function QueensColumn({ setup, onSide }: { setup: Setup; onSide: (n: number) => void }) {
  const say = useSay();
  const { n, search } = setup;
  const board = useBoard(n);
  const all = board.solved.length;
  const squares = queensOn(setup);
  const possible = useMemo(() => (search ? 0 : completions(n, squares)), [n, search, squares]);
  const tile = (key: string, value: number, note: string) => ({ key, label: say(key), value, digits: 0, note });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {search ? searchStatus(say, search, all) : handStatus(say, setup, board, possible)}
      </p>
      <SliderField
        label={say("side")}
        unit=""
        value={n}
        min={LEAST_SIDE}
        max={MOST_SIDE}
        step={1}
        digits={0}
        marks={[8]}
        onChange={(v) => onSide(Math.min(MOST_SIDE, Math.max(LEAST_SIDE, Math.round(v))))}
      />
      <Figures
        tiles={
          search
            ? [
                tile("boards", search.boards, say("boards_note", { all: board.boards })),
                tile("tests", search.tests, say("tests_note")),
                tile("found", search.found, say("found_note", { all })),
              ]
            : [
                tile("free", free(n, squares).length, say("free_note")),
                tile("possible", possible, say("possible_note")),
              ]
        }
      />
      <p className="text-sm">
        {say("count", { n, ways: board.anywhere, all })} {all > 0 && say("families", { families: board.families })}
      </p>
    </>
  );
}
