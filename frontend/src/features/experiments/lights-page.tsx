import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LightsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lights";
import { ExhibitFrame } from "./exhibit-frame";
import { LightsComputed, LightsModel, LightsTrick } from "./lights-sections";
import { BoardView } from "./lights-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  deal,
  figures,
  GOALS,
  GRID_FEWEST,
  GRID_MOST,
  press,
  reduce,
  RING_FEWEST,
  RING_MOST,
  SHAPES,
  solve,
  type Board,
  type Goal,
  type LightsFigures,
  type Reduction,
  type Shape,
} from "./simulate/lights";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the board, the goal, the seed and the lamps the round starts from. */
interface Setup {
  board: Board;
  goal: Goal;
  seed: number;
  start: number[];
}

/** A round: the lamps now, how often each key was pressed, and the keys "Solve" still has to press. */
interface Round {
  start: number[];
  lit: number[];
  counts: number[];
  queue: number[];
}

/** "Solve" presses one key every this many seconds; the preview one every 0.8 s, then holds the goal 2 s. */
const SOLVE_STEP_S = 0.45;
const PREVIEW_STEP_S = 0.8;
const PREVIEW_HOLD_S = 2;
/** The size slider's ends and mark for each shape, and the size a shape starts at when chosen. */
const SIZES: Record<Shape, { fewest: number; most: number; mark: number }> = {
  ring: { fewest: RING_FEWEST, most: RING_MOST, mark: 7 },
  grid: { fewest: GRID_FEWEST, most: GRID_MOST, mark: 5 },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

function startOf(start: LightsRequest): Setup {
  const board: Board = { shape: start.shape, size: start.size };
  return { board, goal: start.goal, seed: start.seed, start: deal(board, start.seed) };
}

/** The setup a check case asks for, over the reader's: its board and goal, its lamps or the seed's start. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const shape = SHAPES.find((s) => s === setting.shape) ?? current.board.shape;
  const board: Board = { shape, size: Math.round(settingNumber(setting, "size", current.board.size)) };
  const goal = GOALS.find((g) => g === setting.goal) ?? current.goal;
  const seed = Math.round(settingNumber(setting, "seed", current.seed));
  const given = typeof setting.lamps === "string" ? [...setting.lamps].map(Number) : null;
  return { board, goal, seed, start: given ?? deal(board, seed) };
}

const freshRound = (start: number[]): Round => ({ start, lit: start, counts: start.map(() => 0), queue: [] });

/** The round after `key` is pressed once. */
function pressed(board: Board, round: Round, key: number): Round {
  return {
    ...round,
    lit: press(board, round.lit, key),
    counts: round.counts.map((c, i) => (i === key ? c + 1 : c)),
  };
}

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** The line under the controls: at the goal, how far it is, or that it cannot be reached. */
function statusOf(t: Translate, locale: string, goal: Goal, shown: LightsFigures, made: number): string {
  const s = (key: string, values?: Record<string, string | number>) =>
    t(`experiments.lights.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  if (shown.presses === 0) return s(`done_${goal}`, { n: n(shown.lamps), made: n(made) });
  if (shown.presses === null) {
    const share = formatNumber(100 * shown.share, shown.share < 0.25 ? 2 : 0, locale);
    return s("stuck", { lit: n(shown.lit), n: n(shown.lamps), share });
  }
  return s("open", { lit: n(shown.lit), n: n(shown.lamps), count: shown.presses, fewest: n(shown.presses) });
}

/** 2^k written out up to a million, as a power beyond. */
function powerOfTwo(k: number, locale: string): string {
  if (k <= 20) return formatNumber(2 ** k, 0, locale);
  const digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return `2${[...String(k)].map((d) => digits[Number(d)]).join("")}`;
}

/**
 * All the lights on (`experiments.lights`): a ring of lamps or a grid, each
 * key switching its own lamp and its neighbours, the fewest keys to all on or
 * all off, the share of starts that can be solved — all from the browser port
 * (`simulate/lights.ts`, held to the engine by `simulate.test.ts`). No route.
 * Nothing is held back: "Solve" presses the answer, "Show keys" marks it.
 */
export function LightsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lights as LightsRequest | undefined) ?? null;
  // Kept while the defaults stay: a round belongs to its start, compared by identity.
  const first = useMemo(() => (start ? startOf(start) : null), [start]);
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? first;
  // A check case's "Set it up": the board, the goal and the lamps.
  useCheckSetting("lights", (setting) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="lights"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lights.at.ring")}</p>
          <p>{t("experiments.lights.at.goal")}</p>
          <p>{t("experiments.lights.at.guess")}</p>
        </>
      }
      whatHappens={<LightsModel />}
      computed={<LightsComputed />}
      sweetSpot={<LightsTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PlayCard setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The board's shape and the goal, above the board. */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lights.play.${key}`);
  const reshape = (shape: Shape) => {
    const board: Board = { shape, size: SIZES[shape].mark };
    onSetup({ ...setup, board, start: deal(board, setup.seed) });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.board.shape}
        onChange={reshape}
        options={SHAPES.map((s) => ({ value: s, label: p(`shapes.${s}`) }))}
      />
      <ToggleGroup
        label={p("goal")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.goal}
        onChange={(goal: Goal) => onSetup({ ...setup, goal })}
        options={GOALS.map((g) => ({ value: g, label: p(`goals.${g}`) }))}
      />
    </div>
  );
}

/** The size slider, the marking switch, the status and the figures, in the column beside the board. */
function Controls({
  setup,
  onSetup,
  shown,
  round,
  show,
  onShow,
}: Readonly<{
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: LightsFigures;
  round: Round;
  show: boolean;
  onShow: (on: boolean) => void;
}>) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string | number>) => t(`experiments.lights.play.${key}`, o);
  const { shape } = setup.board;
  const ends = SIZES[shape];
  const resize = (v: number) => {
    const board: Board = { shape, size: Math.round(clamp(v, ends.fewest, ends.most)) };
    if (board.size !== setup.board.size) onSetup({ ...setup, board, start: deal(board, setup.seed) });
  };
  const other = setup.goal === "on" ? "off" : "on";
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <>
      <SliderField
        label={p(`size_${shape}`)}
        unit=""
        value={setup.board.size}
        min={ends.fewest}
        max={ends.most}
        step={1}
        digits={0}
        marks={[ends.mark]}
        hint={p(`size_${shape}_hint`)}
        onChange={resize}
      />
      <Switch label={p("show")} description={p("show_hint")} checked={show} onCheckedChange={onShow} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, locale, setup.goal, shown, sum(round.counts))}
      </p>
      <Figures
        tiles={[
          { key: "lit", label: p("lit"), value: shown.lit, digits: 0, note: p("of", { n: n(shown.lamps) }) },
          {
            key: "fewest",
            label: p("fewest"),
            value: shown.presses,
            digits: 0,
            note: p("other", {
              goal: p(`goals.${other}`),
              k: shown.other_presses === null ? "–" : n(shown.other_presses),
            }),
          },
          {
            key: "made",
            label: p("made"),
            value: sum(round.counts),
            digits: 0,
            note: p("odd", { k: n(round.counts.filter((c) => c % 2 === 1).length) }),
          },
          { key: "ways", label: p("ways"), value: shown.ways, digits: 0, note: p("rank", { r: n(shown.rank) }) },
          {
            key: "share",
            label: p("share"),
            value: 100 * shown.share,
            digits: shown.share < 0.25 ? 2 : 0,
            unit: "%",
            note: p("starts", { some: powerOfTwo(shown.rank, locale), all: powerOfTwo(shown.lamps, locale) }),
          },
        ]}
      />
    </>
  );
}

/** The round of `setup`: its lamps and presses, kept while its start stays, and what the keys do. */
function useRound(setup: Setup) {
  const [held, setHeld] = useState<Round>(() => freshRound(setup.start));
  const round = held.start === setup.start ? held : freshRound(setup.start);
  const red = useMemo<Reduction>(() => reduce(setup.board), [setup.board]);
  const shown = figures(setup.board, round.lit, setup.goal, red);
  return { round, setRound: setHeld, red, shown };
}

function PlayCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { round, setRound, shown } = useRound(setup);
  const { running, setRunning } = useRunning({ initially: false });
  const [show, setShow] = useState(false);
  const clock = useRef(0);
  const { board } = setup;

  useFrameLoop(running && round.queue.length > 0, (dt) => {
    clock.current += dt;
    if (clock.current < SOLVE_STEP_S) return;
    clock.current = 0;
    const [key, ...rest] = round.queue;
    setRound({ ...pressed(board, round, key), queue: rest });
    if (rest.length === 0) setRunning(false);
  });

  /** "Solve": the fewest keys pressed one by one; for a reader who asked for reduced motion all at once. */
  const solve = () => {
    const keys = shown.keys ?? [];
    clock.current = 0;
    if (startsRunning()) {
      setRound({ ...round, queue: keys });
      setRunning(true);
      return;
    }
    setRound(keys.reduce<Round>((r, key) => pressed(board, r, key), { ...round, queue: [] }));
  };
  const pressKey = (key: number) => setRound({ ...pressed(board, round, key), queue: [] });
  const change = (next: Setup) => {
    setRunning(false);
    setRound({ ...round, queue: [] });
    onSetup(next);
  };
  const p = (key: string) => t(`experiments.lights.play.${key}`);
  const busy = round.queue.length > 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={busy || !shown.keys || shown.presses === 0} onClick={solve}>
            {p("solve")}
          </Button>
          <RestartButton
            labels={{ restart: p("again") }}
            disabled={sum(round.counts) === 0}
            onClick={() => {
              setRunning(false);
              setRound(freshRound(setup.start));
            }}
          />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => {
              const seed = (setup.seed + 1) >>> 0;
              change({ ...setup, seed, start: deal(board, seed) });
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            <BoardView
              board={board}
              lit={round.lit}
              counts={round.counts}
              marked={show ? shown.keys : null}
              onPress={busy ? undefined : pressKey}
            />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${board.shape}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={change} shown={shown} round={round} show={show} onShow={setShow} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The page's ring solved over and over, one key at a time, each solved ring held a moment, for the overview. */
export function LightsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lights as LightsRequest | undefined;
  return start ? <LightsPreviewPlay setup={startOf(start)} paused={paused} /> : <PreviewPending />;
}

function LightsPreviewPlay({ setup, paused }: { setup: Setup; paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  const { board, goal, start } = setup;
  // The keys the page would press, in order: 1 a key to press.
  const keys = useMemo(
    () => (solve(board, start, goal) ?? []).flatMap((v, key) => (v ? [key] : [])),
    [board, start, goal],
  );
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const k = Math.min(
    keys.length,
    Math.floor((time % (keys.length * PREVIEW_STEP_S + PREVIEW_HOLD_S)) / PREVIEW_STEP_S),
  );
  const round = keys.slice(0, k).reduce<Round>((r, key) => pressed(board, r, key), freshRound(start));
  return <BoardView board={board} lit={round.lit} counts={round.counts} marked={keys.slice(k)} />;
}
