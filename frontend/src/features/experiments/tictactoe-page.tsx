import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TictactoeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tictactoe";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  after,
  chances,
  checked,
  empty,
  EMPTY,
  figures,
  MARKS,
  move,
  over,
  turn,
  value,
  winner,
  type Mark,
} from "./simulate/tictactoe";
import { SIDE } from "./stage";
import { TictactoeComputed, TictactoeModel, TictactoeTrick } from "./tictactoe-sections";
import { BoardView, ChancesChart, type Thought } from "./tictactoe-views";
import { useExperimentsDefaults } from "./use-experiments";

type Say = (key: string, o?: Record<string, string>) => string;

/** How long the page shows what it sees and which square it takes before it marks it, ms. */
const SHOWN_MS = 2000;
/** The preview: the page against itself from its third move on, so long a move, then a rest, s. */
const PREVIEW_START = "x...o....";
const PREVIEW_MOVE_S = 2.4;
const PREVIEW_REST_S = 3;
/** The marks as they are written in a sentence. */
const SIGNS: Record<Mark, string> = { x: "×", o: "○" };
/** The chart's points: the share of moves by lot, ten per cent apart. */
const SHARES = Array.from({ length: 11 }, (_, k) => k / 10);

/** What the one to move can make of every empty square: its value from their side, and the games behind it. */
function thoughtsOf(board: string): ReadonlyMap<number, Thought> {
  const sign = turn(board) === "x" ? 1 : -1;
  return new Map(
    (over(board) ? [] : empty(board)).map((square) => {
      const next = after(board, square);
      // `|| 0`: a nought's draw is 0, not -0.
      return [square, { value: sign * value(next) || 0, games: figures(next).games }];
    }),
  );
}

/**
 * The opponent who never loses (`experiments.tictactoe`): noughts and crosses against the page, which plays every game to its
 * end before it moves. All from the browser port (`simulate/tictactoe.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults; nothing of a game is stored or sent.
 */
export function TictactoePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tictactoe as TictactoeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="tictactoe"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tictactoe.at.board")}</p>
          <p>{t("experiments.tictactoe.at.play")}</p>
        </>
      }
      whatHappens={<TictactoeModel />}
      computed={<TictactoeComputed />}
      sweetSpot={<TictactoeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TictactoePlay request={start} />
      )}
    </ExhibitFrame>
  );
}

/** A whole game of the page against itself: every board, and the square marked next. */
function wholeGame(start: string): { board: string; next: number | null }[] {
  const game: { board: string; next: number | null }[] = [];
  let board = start;
  while (!over(board)) {
    const next = move(board, 0, 0, 0.5);
    game.push({ board, next });
    board = after(board, next);
  }
  return [...game, { board, next: null }];
}

/** The page against itself, what it sees written on the squares: it ends in a draw every time. */
export function TictactoePreview({ paused }: PreviewProps) {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const game = useMemo(() => wholeGame(PREVIEW_START), []);
  const last = game.length - 1;
  const within = clock % (last * PREVIEW_MOVE_S + PREVIEW_REST_S);
  const at = Math.min(last, Math.floor(within / PREVIEW_MOVE_S));
  const { board, next } = game[at];
  const thoughts = useMemo(() => thoughtsOf(board), [board]);
  if (!defaults.data?.tictactoe) return <PreviewPending />;
  const marked = within / PREVIEW_MOVE_S - at > 0.5;
  return (
    <BoardView
      board={board}
      thoughts={thoughts}
      chosen={marked ? next : null}
      label={t("experiments.tictactoe.view_board")}
    />
  );
}

/** Where the game stands. The page's two draws are made with the move before, so what it is about to do can be shown. */
interface Game {
  /** The board this game began with. */
  start: string;
  you: Mark;
  board: string;
  lot: number;
  pick: number;
  /** The square the page marked last, and whether by lot. */
  marked: { square: number; byLot: boolean } | null;
}

const begin = (start: string, you: Mark): Game => ({
  start,
  you,
  board: start,
  lot: Math.random(),
  pick: Math.random(),
  marked: null,
});

/** What the reader is told: whose turn it is, what the page is about to do and why, or how the game ended. */
function statusOf(s: Say, game: Game, mistakes: number, locale: string): string {
  const { board, you, lot, pick, marked } = game;
  if (over(board)) {
    const won = winner(board);
    return s(won === null ? "end.drawn" : won === you ? "end.you" : "end.page");
  }
  if (turn(board) !== you) {
    const square = String(move(board, mistakes, lot, pick) + 1);
    if (lot < mistakes) return s("page_draws", { square });
    return s("page_sees", { square, games: formatNumber(figures(board).games, 0, locale) });
  }
  if (!marked) return s("your_turn", { mark: SIGNS[you] });
  return s(marked.byLot ? "page_drew" : "page_took", { square: String(marked.square + 1) });
}

/** The game, the reader's move, and the page's a moment later. */
function useGame(request: TictactoeRequest) {
  const [mistakes, setMistakes] = useState(request.mistakes);
  const [game, setGame] = useState<Game>(() => begin(request.board, request.you));
  const pages = !over(game.board) && turn(game.board) !== game.you;

  // The page shows what it sees and its square first, then marks it.
  useEffect(() => {
    if (!pages) return;
    const timer = setTimeout(() => {
      const square = move(game.board, mistakes, game.lot, game.pick);
      setGame({ ...game, board: after(game.board, square), marked: { square, byLot: game.lot < mistakes } });
    }, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [pages, game, mistakes]);

  const mark = (square: number) => {
    if (pages || over(game.board)) return;
    setGame({ ...game, board: after(game.board, square), lot: Math.random(), pick: Math.random() });
  };
  const anew = (start: string, you: Mark) => setGame(begin(start, you));
  return { game, pages, mistakes, setMistakes, mark, anew };
}

function TictactoePlay({ request }: { request: TictactoeRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const { game, pages, mistakes, setMistakes, mark, anew } = useGame(request);
  const { board, start, you } = game;
  const ended = over(board);

  // A check case's "Set it up": its board, the reader to move, the values shown.
  useCheckSetting("tictactoe", (setting) => {
    const set = checked(String(setting.board));
    anew(set, turn(set));
    setMistakes(settingNumber(setting, "mistakes", 0));
    setOpen(true);
    return true;
  });

  const thoughts = useMemo(() => thoughtsOf(board), [board]);
  const ahead = useMemo(() => figures(board), [board]);
  const rows = useMemo(() => SHARES.map((share) => chances({ board: start, you, mistakes: share })), [start, you]);
  const now = useMemo(() => chances({ board: start, you, mistakes }), [start, you, mistakes]);
  const p: Say = (key, o) => t(`experiments.tictactoe.play.${key}`, o);
  const n = (count: number) => formatNumber(count, 0, locale);
  const chosen = pages ? move(board, mistakes, game.lot, game.pick) : null;
  const shown = !ended && (open || pages);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton onClick={() => anew(EMPTY, you)} disabled={board === EMPTY} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), game, mistakes, locale)}
          </p>
          <Switch label={p("open")} description={p("open_hint")} checked={open} onCheckedChange={setOpen} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <BoardView
              board={board}
              thoughts={shown ? thoughts : null}
              chosen={chosen}
              label={t("experiments.tictactoe.view_board")}
              onMark={pages || ended ? undefined : mark}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(shown ? "caption_open" : "caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <ChancesChart rows={rows} share={mistakes} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("mistakes")}
            unit="%"
            value={Math.round(100 * mistakes)}
            min={0}
            max={100}
            step={10}
            digits={0}
            hint={p("mistakes_hint")}
            onChange={(percent) => setMistakes(Math.min(100, Math.max(0, percent)) / 100)}
          />
          <ToggleGroup
            label={p("first")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={you}
            onChange={(as: Mark) => anew(EMPTY, as)}
            options={MARKS.map((as) => ({ value: as, label: p(`firsts.${as}`) }))}
          />
          {!ended && (
            <div className="space-y-2">
              <Figures
                title={p("ahead")}
                tiles={[
                  { key: "games", label: p("games"), value: ahead.games, digits: 0 },
                  { key: "positions", label: p("positions"), value: ahead.positions, digits: 0 },
                  { key: "pruned", label: p("pruned"), value: ahead.pruned, digits: 0 },
                  { key: "different", label: p("different"), value: ahead.different, digits: 0 },
                ]}
              />
              <p className="text-caption text-muted">
                {p("ends", { cross: n(ahead.cross), nought: n(ahead.nought), drawn: n(ahead.drawn) })}
              </p>
            </div>
          )}
          <Figures
            title={p("guess")}
            tiles={[
              { key: "wins", label: p("wins"), value: 100 * now[0], digits: 1, unit: "%" },
              { key: "draws", label: p("draws"), value: 100 * now[1], digits: 1, unit: "%" },
              { key: "losses", label: p("losses"), value: 100 * now[2], digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
