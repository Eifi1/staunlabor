import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, prefersReducedMotion, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RandomplayerRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/randomplayer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RandomplayerComputed, RandomplayerModel, RandomplayerTrick } from "./randomplayer-sections";
import { GridView } from "./randomplayer-views";
import {
  gameOf,
  playout,
  search,
  SIDES,
  TRAP,
  turn,
  WAYS,
  type Search,
  type Side,
  type Way,
} from "./simulate/randomplayer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Say = (key: string, o?: Record<string, string>) => string;

/** How many games by lot a move may cost, as the reader chooses. */
const BUDGETS = [10, 100, 1000, 10_000] as const;
/** The search is shown at these numbers of games on its way to all of them, each so long, and the end longer, ms. */
const STOPS = [10, 30, 100, 300, 1000, 3000] as const;
const STOP_MS = 500;
const SHOWN_MS = 1800;
/** The preview: the page against itself from its second move on, with so many games a move, so long a move, then a rest, s. */
const PREVIEW = { start: "4", games: 300, move_s: 1.6, rest_s: 4 };

/**
 * The computer that plays by dice (`experiments.randomplayer`): four in a row against a page that knows only the rules and plays
 * thousands of games by lot before each move. All from the browser port (`simulate/randomplayer.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults; nothing of a game is stored or sent.
 */
export function RandomplayerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.randomplayer as RandomplayerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="randomplayer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.randomplayer.at.game")}</p>
          <p>{t("experiments.randomplayer.at.here")}</p>
        </>
      }
      whatHappens={<RandomplayerModel />}
      computed={<RandomplayerComputed />}
      sweetSpot={<RandomplayerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RandomplayerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A whole game of the page against itself: every grid, and what the page found out before it moved on. */
function wholeGame(): { moves: string; found: Search | null }[] {
  const game: { moves: string; found: Search | null }[] = [];
  let moves = PREVIEW.start;
  while (!gameOf(moves).over) {
    const found = search({ moves, you: "first", way: "tree", games: PREVIEW.games, seed: moves.length });
    game.push({ moves, found });
    moves += String(found.chosen);
  }
  return [...game, { moves, found: null }];
}

/** The page against itself, the shares over its columns. */
export function RandomplayerPreview({ paused }: PreviewProps) {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((before) => before + dt));
  const game = useMemo(() => wholeGame(), []);
  const last = game.length - 1;
  const within = clock % (last * PREVIEW.move_s + PREVIEW.rest_s);
  const at = Math.min(last, Math.floor(within / PREVIEW.move_s));
  if (!defaults.data?.randomplayer) return <PreviewPending />;
  const { moves, found } = game[at];
  const marked = within / PREVIEW.move_s - at > 0.5;
  return (
    <GridView
      moves={moves}
      says={found?.columns}
      chosen={marked ? found?.chosen : null}
      label={t("experiments.randomplayer.view_grid")}
    />
  );
}

/** Where the game stands: the columns so far, the reader's side, the lots' seed, how far the page's search is shown, a game by lot on
 *  show, and the column the page took last. */
interface Play {
  moves: string;
  you: Side;
  seed: number;
  stop: number;
  sample: string;
  took: number | null;
}

const begin = (moves: string, you: Side, seed: number): Play => ({ moves, you, seed, stop: 0, sample: "", took: null });
const anySeed = () => Math.floor(Math.random() * 2 ** 32);

/** The numbers of games at which a search of `games` is shown; a reader who asked for reduced motion sees its end only. */
function stopsOf(games: number): number[] {
  return prefersReducedMotion(false) ? [games] : [...STOPS.filter((stop) => stop < games), games];
}

/** The game, the reader's move, and the page's once its search has been shown. */
function useGame(start: RandomplayerRequest) {
  const [play, setPlay] = useState<Play>(() => begin(start.moves, start.you, start.seed));
  const [way, setWay] = useState<Way>(start.way);
  const [games, setGames] = useState(start.games);
  const { moves, you, seed, stop } = play;
  const { over } = gameOf(moves);
  const pages = !over && turn(moves) !== you;
  const stops = stopsOf(games);
  const shown = pages ? stops[Math.min(stop, stops.length - 1)] : games;
  const found = useMemo(
    () => (gameOf(moves).over ? null : search({ moves, you, way, games: shown, seed })),
    [moves, you, way, shown, seed],
  );
  const done = shown === games;

  // The search is shown as it grows, then its column, then the stone falls.
  useEffect(() => {
    if (!pages || !found) return;
    const timer = setTimeout(
      () =>
        setPlay((before) =>
          done
            ? {
                ...begin(before.moves + String(found.chosen), before.you, (before.seed + 1) >>> 0),
                took: found.chosen,
              }
            : { ...before, stop: before.stop + 1 },
        ),
      done ? SHOWN_MS : STOP_MS,
    );
    return () => clearTimeout(timer);
  }, [pages, found, done]);

  /** Another way of thinking: the search begins again. */
  const think = (change: { way?: Way; games?: number }) => {
    if (change.way) setWay(change.way);
    if (change.games) setGames(change.games);
    setPlay((before) => ({ ...before, stop: 0 }));
  };
  const dropIn = (column: number) => {
    if (!pages && !over) setPlay(begin(moves + String(column), you, (seed + 1) >>> 0));
  };
  return { play, setPlay, way, games, think, dropIn, pages, over, shown, done, found };
}
type GameState = ReturnType<typeof useGame>;

/** What the reader is told: whose turn it is, what the page has found and will do, or how the game ended. */
function statusOf(say: Say, { play, pages, way, shown, done, found }: GameState, locale: string): string {
  const { moves, you, took } = play;
  if (!found) {
    const { winner } = gameOf(moves);
    return say(winner === null ? "end.drawn" : winner === you ? "end.you" : "end.page");
  }
  if (!pages) return took === null ? say("your_turn") : say("page_took", { n: String(took) });
  if (!done) return say("thinking", { games: formatNumber(shown, 0, locale) });
  const taken = found.columns.find(({ column }) => column === found.chosen);
  return say(way, {
    n: String(found.chosen),
    share: formatNumber(100 * (taken?.share ?? 0), 0, locale),
    games: formatNumber(taken?.games ?? 0, 0, locale),
  });
}

/** How the page thinks, who begins, and what it knows of the column it would take. */
function Controls({ state, open, onOpen }: { state: GameState; open: boolean; onOpen: (open: boolean) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.randomplayer.play.${key}`, o);
  const { play, setPlay, way, games, think, pages, found } = state;
  const taken = found?.columns.find(({ column }) => column === found.chosen);
  return (
    <>
      <ToggleGroup
        label={p("games")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(games)}
        onChange={(v: string) => think({ games: Number(v) })}
        options={BUDGETS.map((count) => ({ value: String(count), label: formatNumber(count, 0, locale) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={way}
        onChange={(v: Way) => think({ way: v })}
        options={WAYS.map((one) => ({ value: one, label: p(`ways.${one}`) }))}
      />
      <p className="text-caption text-muted">{p(`way_hint.${way}`)}</p>
      <ToggleGroup
        label={p("first")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={play.you}
        onChange={(you: Side) => setPlay(begin("", you, anySeed()))}
        options={SIDES.map((side) => ({ value: side, label: p(`firsts.${side}`) }))}
      />
      <Switch label={p("open")} description={p("open_hint")} checked={open} onCheckedChange={onOpen} />
      {found && taken && (open || pages) && (
        <Figures
          title={p("column", { n: String(found.chosen) })}
          tiles={[
            { key: "share", label: p("share"), value: 100 * (taken.share ?? 0), digits: 1, unit: "%" },
            { key: "count", label: p("count"), value: taken.games, digits: 0 },
            ...(way === "tree" ? [{ key: "deepest", label: p("deepest"), value: found.deepest, digits: 0 }] : []),
            // A share of naught or all has a scatter of naught by the formula: it says nothing about a handful of games.
            ...(taken.scatter
              ? [{ key: "scatter", label: p("scatter"), value: 100 * taken.scatter, digits: 1, unit: p("points") }]
              : []),
          ]}
        />
      )}
    </>
  );
}

function RandomplayerPlay({ start }: { start: RandomplayerRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const state = useGame(start);
  const { play, setPlay, think, dropIn, pages, over, found } = state;
  const { moves, you, sample } = play;
  const p: Say = (key, o) => t(`experiments.randomplayer.play.${key}`, o);

  // A check case's "Set it up": its grid, the reader to move, the shares shown, with the first seed.
  useCheckSetting("randomplayer", (setting) => {
    const set = String(setting.moves);
    setPlay(begin(set, turn(set), start.seed));
    think({ way: setting.way === "even" ? "even" : "tree", games: settingNumber(setting, "games", start.games) });
    setOpen(true);
    return true;
  });

  const setTrap = () => {
    setPlay(begin(TRAP, "second", start.seed));
    think({ way: "even", games: 1000 });
  };
  const drawn = sample === "" ? null : gameOf(moves + sample);
  const outcome = drawn?.winner === null ? "drawn" : drawn?.winner === you ? "you" : "page";
  const shares = open || pages;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton
            onClick={() => setPlay(begin("", you, anySeed()))}
            disabled={moves === "" && you === "first"}
          />
          <IconAction
            icon={Dices}
            label={p("sample")}
            variant="secondary"
            disabled={over || pages}
            onClick={() => setPlay({ ...play, sample: playout(moves, anySeed()) })}
          />
          <Button size="sm" variant="secondary" onClick={setTrap}>
            {p("trap")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), state, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <GridView
              moves={moves}
              says={shares ? found?.columns : null}
              chosen={shares && state.done ? found?.chosen : null}
              sample={sample}
              label={t("experiments.randomplayer.view_grid")}
              onDrop={pages || over ? undefined : dropIn}
            />
            <figcaption className="text-center text-caption text-muted">
              {drawn
                ? p(`sampled.${outcome}`, { moves: formatNumber(sample.length, 0, locale) })
                : p(shares && !over ? "caption_shares" : "caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls state={state} open={open} onOpen={setOpen} />
        </div>
      </div>
    </WidgetCard>
  );
}
