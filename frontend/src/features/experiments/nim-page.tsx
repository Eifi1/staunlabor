import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Lightbulb } from "lucide-react";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NimRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/nim";
import { ExhibitFrame } from "./exhibit-frame";
import { NimComputed, NimModel, NimTrick } from "./nim-sections";
import { HeapsView, NAMES, SafeMap } from "./nim-views";
import { useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  after,
  goodMoves,
  guessChance,
  heapsOf,
  LASTS,
  MOST,
  nimSum,
  reply,
  type Heaps,
  type Last,
  type Move,
  type Start,
} from "./simulate/nim";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Player = NimRequest["first"];

/** How long the page shows which matches it takes before they are gone, ms. */
const SHOWN_MS = 1200;
/** The preview: a game of the page against itself, so long a move, then a rest, s. */
const PREVIEW_START: Start = { a: 5, b: 7, c: 9, d: 0, last: "wins" };
const PREVIEW_MOVE_S = 1.6;
const PREVIEW_REST_S = 3;
/** A chance below this one is told as "fewer than one in a billion". */
const RAREST = 1e-9;

const PLAYERS: readonly Player[] = ["you", "page"];
const SIZES = ["a", "b", "c", "d"] as const;

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * Who takes the last match (`experiments.nim`): heaps of matches, the reader against the page,
 * which never makes a mistake. All from the browser port (`simulate/nim.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function NimPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.nim as NimRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="nim"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.nim.at.table")}</p>
          <p>{t("experiments.nim.at.play")}</p>
        </>
      }
      whatHappens={<NimModel />}
      computed={<NimComputed />}
      sweetSpot={<NimTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NimPlay request={start} />
      )}
    </ExhibitFrame>
  );
}

/** A whole game of the page against itself: the heaps before every move, and the move. */
function wholeGame(start: Start): { heaps: Heaps; move: Move | null }[] {
  const game: { heaps: Heaps; move: Move | null }[] = [];
  let heaps = heapsOf(start);
  while (Math.max(...heaps) > 0) {
    const move = reply(heaps, start.last);
    game.push({ heaps, move });
    heaps = after(heaps, move);
  }
  return [...game, { heaps, move: null }];
}

/** The page against itself: every group finds its partner at every other move. */
export function NimPreview({ paused }: PreviewProps) {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const game = useMemo(() => wholeGame(PREVIEW_START), []);
  if (!defaults.data?.nim) return <PreviewPending />;
  const last = game.length - 1;
  const within = clock % (last * PREVIEW_MOVE_S + PREVIEW_REST_S);
  const at = Math.min(last, Math.floor(within / PREVIEW_MOVE_S));
  const { heaps, move } = game[at];
  const marked = within / PREVIEW_MOVE_S - at > 0.4;
  return (
    <HeapsView
      heaps={heaps}
      rows={3}
      picked={marked ? move : null}
      by={at % 2 === 0 ? "you" : "page"}
      grouped
      label={t("experiments.nim.view_heaps")}
    />
  );
}

/** Where the game stands. */
interface Game {
  heaps: Heaps;
  turn: Player;
  /** The move made last, and who made it. */
  made: { move: Move; by: Player } | null;
}

const other = (player: Player): Player => (player === "you" ? "page" : "you");
const over = (game: Game) => Math.max(...game.heaps) === 0;
const begin = (start: Start, first: Player): Game => ({ heaps: heapsOf(start), turn: first, made: null });
const play = (game: Game, move: Move): Game => ({
  heaps: after(game.heaps, move),
  turn: other(game.turn),
  made: { move, by: game.turn },
});

/** What the reader is told: whose turn it is, what the page took, a good move, or who won. */
function statusOf(s: Say, { game, last, hinted }: { game: Game; last: Last; hinted: boolean }): string {
  const { heaps, turn, made } = game;
  const said = ([heap, take]: Move) => ({ n: String(take), heap: NAMES[heap] });
  if (made && over(game)) return s(`end.${last}_${made.by}`);
  if (turn === "page") return s("page_takes", said(reply(heaps, last)));
  if (hinted) {
    const good = goodMoves(heaps, last);
    return good.length > 0 ? s("good", said(reply(heaps, last))) : s("none");
  }
  return made ? s("page_took", said(made.move)) : s("your_turn");
}

/** How many games one who only guesses plays to win one: the tile's number, or why it has none. */
function guessTile(p: Say, chance: number, locale: string): Tile {
  const games = chance < RAREST ? null : 1 / chance;
  const note =
    chance === 0 ? p("guess_never") : chance < RAREST ? p("guess_rare", { n: formatNumber(1e9, 0, locale) }) : null;
  return {
    key: "guess",
    label: p("guess"),
    value: games,
    digits: games !== null && games < 100 && Math.abs(games - Math.round(games)) > 1e-6 ? 1 : 0,
    note: note ?? p("guess_note"),
  };
}

/** The game, the reader's mark and what the page does when it is its turn. */
function useGame(request: NimRequest) {
  const [first, setFirst] = useState<Player>(request.first);
  const [start, setStart] = useState<Start>(() => {
    const { a, b, c, d, last } = request;
    return { a, b, c, d, last };
  });
  const [game, setGame] = useState<Game>(() => begin(start, first));
  const [picked, setPicked] = useState<Move | null>(null);
  const [hinted, setHinted] = useState(false);
  const { last } = start;
  const ended = over(game);

  /** Another start, another rule or another one to begin: a new game. */
  const anew = (next: Partial<Start> = {}, by: Player = first) => {
    const begun = { ...start, ...next };
    setStart(begun);
    setFirst(by);
    setGame(begin(begun, by));
    setPicked(null);
    setHinted(false);
  };

  // The page shows its move first, then the matches are gone.
  useEffect(() => {
    if (game.turn !== "page" || over(game)) return;
    const timer = setTimeout(() => setGame(play(game, reply(game.heaps, last))), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [game, last]);

  const yours = game.turn === "you" && !ended;
  const pick = (move: Move | null) => {
    if (yours) setPicked(move);
  };
  const take = () => {
    if (!yours || !picked) return;
    setGame(play(game, picked));
    setPicked(null);
    setHinted(false);
  };
  const hint = () => {
    setHinted(true);
    setPicked(goodMoves(game.heaps, last).length > 0 ? reply(game.heaps, last) : null);
  };
  const shown = game.turn === "page" && !ended ? reply(game.heaps, last) : picked;
  return { start, first, game, shown, picked, hinted, yours, ended, anew, pick, take, hint };
}

function NimPlay({ request }: { request: NimRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [grouped, setGrouped] = useState(false);
  const { start, first, game, shown, picked, hinted, yours, ended, anew, pick, take, hint } = useGame(request);
  const { last } = start;

  // A check case's "Set it up": its heaps, laid out in groups, the reader to move.
  useCheckSetting("nim", (setting) => {
    const size = (key: (typeof SIZES)[number]) => settingNumber(setting, key, start[key]);
    anew(
      {
        a: size("a"),
        b: size("b"),
        c: size("c"),
        d: size("d"),
        last: LASTS.find((name) => name === setting.last) ?? last,
      },
      "you",
    );
    setGrouped(true);
    return true;
  });

  // A slider in the hand goes ahead of the sum over all games.
  const begun = useDeferredValue(start);
  const chance = useMemo(() => guessChance(heapsOf(begun), begun.last), [begun]);
  const p: Say = (key, o) => t(`experiments.nim.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" variant="accent" disabled={!yours || !picked} onClick={take}>
            {p("take")}
          </Button>
          <RestartButton onClick={() => anew()} disabled={!game.made && !picked && !hinted} />
          <IconAction icon={Lightbulb} label={p("hint_button")} variant="secondary" onClick={hint} disabled={!yours} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), { game, last, hinted })}
          </p>
          <Switch label={p("groups")} description={p("groups_hint")} checked={grouped} onCheckedChange={setGrouped} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HeapsView
              heaps={game.heaps}
              rows={start.d > 0 ? 4 : 3}
              picked={shown}
              by={game.turn}
              grouped={grouped}
              label={t("experiments.nim.view_heaps")}
              hands={{ pick, take }}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(grouped ? "caption_groups" : "caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-sm space-y-1">
            <SafeMap heaps={game.heaps} last={last} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nim.map.caption", { c: String(game.heaps[2]), d: String(game.heaps[3]) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {grouped && !ended && (
            <Figures
              tiles={[
                { key: "sum", label: p("sum"), value: nimSum(game.heaps), digits: 0, note: p("sum_note") },
                { key: "good", label: p("good"), value: goodMoves(game.heaps, last).length, digits: 0 },
              ]}
            />
          )}
          <NimControls start={start} first={first} anew={anew} />
          <Figures title={p("this_start")} tiles={[guessTile(p, chance, locale)]} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the last match does, who begins, and how many matches lie in each heap. */
function NimControls({
  start,
  first,
  anew,
}: {
  start: Start;
  first: Player;
  anew: (next?: Partial<Start>, by?: Player) => void;
}) {
  const { t } = useTranslation();
  const p: Say = (key, o) => t(`experiments.nim.play.${key}`, o);
  return (
    <>
      <ToggleGroup
        label={p("last")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={start.last}
        onChange={(last: Last) => anew({ last })}
        options={LASTS.map((last) => ({ value: last, label: p(`lasts.${last}`) }))}
      />
      <ToggleGroup
        label={p("first")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={first}
        onChange={(by: Player) => anew({}, by)}
        options={PLAYERS.map((by) => ({ value: by, label: p(`firsts.${by}`) }))}
      />
      {SIZES.map((key, k) => (
        <SliderField
          key={key}
          label={p("size", { heap: NAMES[k] })}
          unit=""
          value={start[key]}
          min={key === "d" ? 0 : 1}
          max={MOST}
          step={1}
          digits={0}
          hint={key === "d" ? p("fourth_hint") : undefined}
          onChange={(v) => anew({ ...start, [key]: Math.min(MOST, Math.max(key === "d" ? 0 : 1, Math.round(v))) })}
        />
      ))}
    </>
  );
}
