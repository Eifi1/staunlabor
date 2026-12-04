import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices, ListChecks } from "lucide-react";
import { Button, CheckboxGroup, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DICE,
  MOST_ROWS,
  apart,
  apartCurve,
  fade,
  landing,
  magicianMisses,
  meanStep,
  meeting,
  path,
  tally,
  throwRow,
} from "./simulate/snake";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What a press throws besides the next row: ten rows, a hundred, a thousand. */
const BATCHES = [10, 100, 1000] as const;

/** From this many rows the chance and the chart are out: enough rows for the
 *  reader's own count to have said something first. */
const HELD_UNTIL = 10;

/** The row the slider offers: from as many dice as the largest die has faces,
 *  so every start fits, to twice the exhibit's sixty. */
const FEWEST_DICE = 12;
const MOST_ON_PAGE = 120;

/** The drawing: dice in a row of the snake, the width, the margin, a die's cell
 *  and its size, the rows' pitch (room for the hops' arcs above each row). */
const PER_ROW = 12;
const VIEW = { width: 320, margin: 4, cell: 26, die: 20, pitch: 40, top: 22 } as const;

/** A hop every so many seconds, all paths at once: slow enough to follow one. */
const HOP_S = 0.3;
/** The preview: the hops of all six paths, the row held a moment, then the next seed's. */
const PREVIEW_HOLD_S = 2;
const PREVIEW_START_S = 6 * HOP_S + 0.05;

/** The paths' colours, start by start, and the colour where they all meet. */
const FIRST_HUE = 1;
const MEET_HUE = 0;

type Build = { dice: number; sides: number };

/** Where a six-sided die's pips sit, in its half size. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};

/** A case's starts, written "1 2": the dice of the row's first `sides` it names, or `fallback`. */
function settingStarts(setting: CheckSetting, sides: number, fallback: number[]): number[] {
  const value = setting.starts;
  if (typeof value !== "string") return fallback;
  const starts = value
    .split(" ")
    .map(Number)
    .filter((s) => Number.isInteger(s) && s >= 1 && s <= sides);
  return starts.length > 0 ? starts : fallback;
}

/** The starts kept on the first `sides` dice, at least the first. */
function within(starts: readonly number[], sides: number): number[] {
  const kept = [...new Set(starts)].filter((s) => s <= sides).sort((a, b) => a - b);
  return kept.length > 0 ? kept : [1];
}

/** Every start on the first `sides` dice. */
const everyStart = (sides: number) => Array.from({ length: sides }, (_, i) => i + 1);

/**
 * The dice snake (`experiments.snake`): a row of dice thrown from the seeded
 * generator of the browser port (`simulate/snake.ts`, held to the engine by
 * `simulate.test.ts`), the paths from the starts the reader ticks drawn hop by
 * hop, the rows counted, and the exact chance that the paths end on the same
 * die from the chain of their gaps. No route.
 */
export function SnakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.snake;
  const [build, setBuild] = useState<Build | null>(null);
  const [startsHere, setStarts] = useState<number[] | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  // How many rows of the run are thrown: the drawn one is the latest.
  const [rows, setRows] = useState(1);
  const held = useHeld();
  const shown: Build | null = build ?? (data ? { dice: data.dice, sides: data.sides } : null);
  const sides = shown?.sides ?? 6;
  const starts = within(startsHere ?? data?.starts ?? [1], sides);
  const seed = seedHere ?? data?.seed ?? 0;
  const throwTo = (next: number) => {
    setRows(next);
    if (next >= HELD_UNTIL) held.show();
  };
  // A check case's "Set it up": the row's dice, the die and, for a run, its
  // starts, its rows and its seed. A case is an answer asked for, so the held
  // one comes out with it.
  useCheckSetting("snake", (setting) => {
    if (!data || !shown) return false;
    const nextSides = Math.round(settingNumber(setting, "sides", shown.sides));
    setBuild({ dice: Math.round(settingNumber(setting, "dice", shown.dice)), sides: nextSides });
    setStarts(settingStarts(setting, nextSides, starts));
    setRows(Math.min(MOST_ROWS, Math.max(1, Math.round(settingNumber(setting, "rows", rows)))));
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="snake"
      atTheExhibit={
        <>
          <p>{t("experiments.snake.at.row")}</p>
          <p>{t("experiments.snake.at.other")}</p>
          <p>{t("experiments.snake.at.trick")}</p>
        </>
      }
      whatHappens={<SnakeModel />}
      computed={<SnakeComputed />}
      sweetSpot={<SnakeTrick build={shown ?? { dice: 60, sides: 6 }} />}
    >
      {defaults.isPending || !data || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SnakePlay
            build={shown}
            starts={starts}
            seed={seed}
            rows={rows}
            held={held}
            onStarts={setStarts}
            onThrow={throwTo}
          />
          <LengthCard build={shown} starts={starts} held={held} />
          <SnakeChange
            build={shown}
            onChange={(next) => {
              setBuild(next);
              setStarts(within(starts, next.sides));
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Row after row, every start's path hop by hop, each row from the next seed. */
export function SnakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.snake;
  return data ? (
    <SnakePreviewPlay dice={data.dice} sides={data.sides} seed={data.seed} paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function SnakePreviewPlay({ dice, sides, seed, paused }: Build & { seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const starts = everyStart(sides);
  // Each round is its own row, as long in time as its longest path's hops and
  // the hold after them: the rounds before this one are thrown again to find
  // where it starts, a few dozen rows of sixty dice after many minutes.
  let round = 0;
  let left = time;
  for (;;) {
    const faces = throwRow(dice, sides, (seed + round) >>> 0);
    const span = (Math.max(...starts.map((s) => path(faces, s).length)) - 1) * HOP_S + PREVIEW_HOLD_S;
    if (left < span) break;
    left -= span;
    round += 1;
  }
  const rowSeed = (seed + round) >>> 0;
  const faces = useMemo(() => throwRow(dice, sides, rowSeed), [dice, sides, rowSeed]);
  return <SnakeView faces={faces} sides={sides} starts={starts} hops={Math.floor(left / HOP_S)} />;
}

/** Where die `die` (from 1) lies: the snake runs left to right, then back. */
function place(die: number) {
  const row = Math.floor((die - 1) / PER_ROW);
  const column = (die - 1) % PER_ROW;
  const across = row % 2 === 0 ? column : PER_ROW - 1 - column;
  return {
    x: VIEW.margin + (across + 0.5) * VIEW.cell,
    y: VIEW.top + row * VIEW.pitch + VIEW.die / 2,
  };
}

/** A hop's arc, from the top of one die to the top of the next, lifted by
 *  more the farther it goes; a hop round the snake's bend bulges out past it. */
function arc(from: number, to: number): string {
  const a = place(from);
  const b = place(to);
  const top = VIEW.die / 2;
  const row = Math.floor((from - 1) / PER_ROW);
  const turns = row !== Math.floor((to - 1) / PER_ROW);
  const mx = turns ? (row % 2 === 0 ? VIEW.width : 0) : (a.x + b.x) / 2;
  const my = turns ? (a.y + b.y) / 2 - top : a.y - top - (6 + 2.2 * (to - from));
  return `M ${a.x.toFixed(1)} ${(a.y - top).toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${(b.y - top).toFixed(1)}`;
}

/**
 * The row as a snake from above: every die with its eyes (pips on a six-sided
 * die, the number on the others, schematic), the starts ringed in their
 * colours, each path's hops as arcs up to `hops` of them, each path's last die
 * ringed once its path is drawn to the end, and the die where all of them meet
 * lit once the hops reach it. A start die takes a click (`onToggle`).
 */
function SnakeView({
  faces,
  sides,
  starts,
  hops,
  onToggle,
}: {
  faces: number[];
  sides: number;
  starts: number[];
  hops: number;
  onToggle?: (die: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const paths = starts.map((s) => path(faces, s));
  const meet = starts.length > 1 ? meeting(faces, starts) : null;
  // The meeting shows once every path has reached it.
  const meetShown = meet !== null && paths.every((p) => p.indexOf(meet) <= hops);
  const rows = Math.ceil(faces.length / PER_ROW);
  const height = VIEW.top + (rows - 1) * VIEW.pitch + VIEW.die + VIEW.margin + 4;
  const colour = (k: number) => hue(FIRST_HUE + starts[k] - 1);
  const body = faces.map((_, i) => place(i + 1));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.snake.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The snake's body under the dice. */}
      <polyline
        points={body.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.12}
        strokeWidth={VIEW.die + 6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {faces.map((face, i) => {
        const die = i + 1;
        const { x, y } = place(die);
        const startIndex = starts.indexOf(die);
        const lit = meetShown && die === meet;
        const lastOf = paths.findIndex((p) => p[p.length - 1] === die && p.length - 1 <= hops);
        // Where all the paths end on one die, its ring is the meeting's colour.
        const ring = lastOf >= 0 && meet !== null ? hue(MEET_HUE) : lastOf >= 0 ? colour(lastOf) : null;
        const choosable = onToggle !== undefined && die <= sides;
        const r = VIEW.die / 2;
        return (
          <g
            key={die}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            onClick={choosable ? () => onToggle(die) : undefined}
            className={choosable ? "cursor-pointer" : undefined}
          >
            <rect
              x={-r}
              y={-r}
              width={VIEW.die}
              height={VIEW.die}
              rx={4}
              fill={lit ? hue(MEET_HUE) : "var(--bg-surface)"}
              fillOpacity={lit ? 0.45 : 1}
              stroke={startIndex >= 0 ? colour(startIndex) : (ring ?? "currentColor")}
              strokeWidth={startIndex >= 0 || ring !== null ? 2.5 : 1}
              vectorEffect="non-scaling-stroke"
            />
            {sides === 6 ? (
              PIPS[face].map(([px, py], k) => (
                <circle key={k} cx={px * r * 0.5} cy={py * r * 0.5} r={r * 0.17} className="fill-current" />
              ))
            ) : (
              <text textAnchor="middle" dominantBaseline="central" fontSize={r * 1.05} className="fill-current">
                {face}
              </text>
            )}
            {ring !== null && (
              <circle r={r + 4} fill="none" stroke={ring} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            )}
          </g>
        );
      })}
      {paths.map((p, k) =>
        p
          .slice(1, hops + 1)
          .map((to, j) => (
            <path
              key={`${k} ${j}`}
              d={arc(p[j], to)}
              fill="none"
              stroke={meet !== null && p[j] >= meet ? hue(MEET_HUE) : colour(k)}
              strokeWidth={meet !== null && p[j] >= meet ? 2.5 : 1.75}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          )),
      )}
    </svg>
  );
}

/** The row of the run, its paths hop by hop from the start: a new row or a new
 *  start starts the hops over (the component is keyed by both). Under reduced
 *  motion every hop is drawn at once. */
function AnimatedRow({
  faces,
  sides,
  starts,
  onToggle,
}: {
  faces: number[];
  sides: number;
  starts: number[];
  onToggle: (die: number) => void;
}) {
  const longest = Math.max(...starts.map((s) => path(faces, s).length)) - 1;
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : Infinity));
  const done = clock >= longest * HOP_S;
  const { running } = useRunning({});
  useFrameLoop(running && !done, (dt) => setClock((c) => c + dt));
  return <SnakeView faces={faces} sides={sides} starts={starts} hops={Math.floor(clock / HOP_S)} onToggle={onToggle} />;
}

function SnakePlay({
  build,
  starts,
  seed,
  rows,
  held,
  onStarts,
  onThrow,
}: {
  build: Build;
  starts: number[];
  seed: number;
  rows: number;
  held: Held;
  onStarts: (next: number[]) => void;
  onThrow: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { dice, sides } = build;
  const rowSeed = (seed + rows - 1) >>> 0;
  const faces = useMemo(() => throwRow(dice, sides, rowSeed), [dice, sides, rowSeed]);
  const together = useMemo(() => tally(dice, sides, starts, rows, seed), [dice, sides, starts, rows, seed]);
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const lasts = [...new Set(starts.map((s) => path(faces, s).at(-1)!))].sort((a, b) => a - b);
  const meet = meeting(faces, starts);
  const status =
    starts.length === 1
      ? t("experiments.snake.play.status_one", { row: rows, start: starts[0], last: lasts[0] })
      : meet !== null
        ? t("experiments.snake.play.status_met", {
            row: rows,
            starts: list.format(starts.map(String)),
            meet,
            last: lasts[0],
          })
        : t("experiments.snake.play.status_apart", {
            row: rows,
            starts: list.format(starts.map(String)),
            count: lasts.length,
            lasts: list.format(lasts.map(String)),
          });
  const toggle = (die: number) => {
    const next = starts.includes(die) ? starts.filter((s) => s !== die) : [...starts, die];
    if (next.length > 0) onStarts(within(next, sides));
  };
  const all = everyStart(sides);
  return (
    <WidgetCard
      title={t("experiments.snake.play.title")}
      hint={t("experiments.snake.play.hint", { count: sides })}
      actions={
        <>
          <Button size="sm" disabled={rows >= MOST_ROWS} onClick={() => onThrow(rows + 1)}>
            <Dices className="size-4" aria-hidden />
            {t("experiments.snake.play.new")}
          </Button>
          {BATCHES.map((batch) => (
            <Button
              key={batch}
              size="sm"
              variant="secondary"
              disabled={rows >= MOST_ROWS}
              aria-label={t("experiments.snake.play.throw", { batch: formatNumber(batch, 0, locale) })}
              onClick={() => onThrow(Math.min(MOST_ROWS, rows + batch))}
            >
              +{formatNumber(batch, 0, locale)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <CheckboxGroup
            legend={t("experiments.snake.play.starts")}
            layout="horizontal"
            value={starts.map(String)}
            onChange={(next: string[]) => {
              if (next.length > 0) onStarts(within(next.map(Number), sides));
            }}
            options={all.map((die) => ({ value: String(die), label: String(die) }))}
          />
          <Button variant="secondary" size="sm" disabled={starts.length === sides} onClick={() => onStarts(all)}>
            <ListChecks className="size-4" aria-hidden />
            {t("experiments.snake.play.all", { count: sides })}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <AnimatedRow
              key={`${dice} ${sides} ${rowSeed} ${starts.join(" ")}`}
              faces={faces}
              sides={sides}
              starts={starts}
              onToggle={toggle}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.snake.play.caption", { row: rows.toLocaleString(locale), dice, count: sides })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "rows", label: t("experiments.snake.figures.rows"), value: rows, digits: 0 },
              { key: "together", label: t("experiments.snake.figures.together"), value: together, digits: 0 },
              {
                key: "share",
                label: t("experiments.snake.figures.share"),
                value: (100 * together) / rows,
                digits: 1,
              },
              {
                key: "chance",
                label: t("experiments.snake.figures.chance"),
                value: 100 * (1 - apart(starts, dice, sides)),
                digits: 2,
                held: !held.shown,
              },
              {
                key: "all",
                label: t("experiments.snake.figures.all", { count: sides }),
                value: 100 * (1 - apart(all, dice, sides)),
                digits: 2,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">{t("experiments.snake.play.expected", { count: sides })}</p>
          </HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The chance that the paths end together against the row's length, the
 *  starts ticked and every start: held with the answer, which it is. */
function LengthCard({ build, starts, held }: { build: Build; starts: number[]; held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dice, sides } = build;
  const rows = useMemo(() => {
    const these = apartCurve(starts, sides, MOST_ON_PAGE);
    const all = apartCurve(everyStart(sides), sides, MOST_ON_PAGE);
    const far = Math.max(...starts);
    return Array.from({ length: MOST_ON_PAGE - sides + 1 }, (_, k) => {
      const n = sides + k;
      return { x: n, these: 100 * (1 - these[n - far]), all: 100 * (1 - all[n - sides]) };
    });
  }, [starts, sides]);
  const series = [
    { key: "these", label: t("experiments.snake.length.these"), color: hue(FIRST_HUE) },
    { key: "all", label: t("experiments.snake.length.all", { count: sides }), color: hue(MEET_HUE) },
  ];
  return (
    <WidgetCard title={t("experiments.snake.length.title")} hint={t("experiments.snake.length.hint", { count: sides })}>
      {held.shown ? (
        <>
          <SeriesChart
            rows={rows}
            series={series}
            references={[{ axis: "x", value: dice, label: t("experiments.snake.length.now") }]}
            axes={[
              {
                id: "y",
                title: t("experiments.snake.length.value"),
                domain: [0, 100],
                format: (v) => formatNumber(v, 0, locale),
              },
            ]}
            x={{ key: "x", title: t("experiments.snake.length.dice"), format: (v) => formatNumber(v, 0, locale) }}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
        </>
      ) : (
        // One way to the answer on the page, the play card's.
        <p className="text-sm text-secondary">{t("experiments.frame.held")}</p>
      )}
    </WidgetCard>
  );
}

function SnakeChange({ build, onChange }: { build: Build; onChange: (next: Build) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <WidgetCard title={t("experiments.snake.change.title")} hint={t("experiments.snake.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.snake.change.dice")}
          unit=""
          value={build.dice}
          min={FEWEST_DICE}
          max={MOST_ON_PAGE}
          step={1}
          digits={0}
          onChange={(v) => onChange({ ...build, dice: Math.round(v) })}
        />
        <ToggleGroup
          label={t("experiments.snake.change.die")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={String(build.sides)}
          onChange={(v: string) => onChange({ ...build, sides: Number(v) })}
          options={DICE.map((sides) => ({
            value: String(sides),
            label: t("experiments.snake.change.die_option", { sides }),
          }))}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.snake.change.status", {
          mean: formatNumber(meanStep(build.sides), 1, locale),
          count: build.sides,
        })}
      </p>
    </WidgetCard>
  );
}

function SnakeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.snake.symbols.${key}`);
  const sides = { tex: "s", meaning: s("s"), unit: "1" };
  return (
    <>
      <p>{t("experiments.snake.model.intro")}</p>
      <Equation
        tex={String.raw`\langle a \rangle = \frac{1 + 2 + \dots + s}{s} = \frac{s + 1}{2} = 3.5`}
        reads={t("experiments.snake.model.step")}
        symbols={[
          { tex: String.raw`\langle a \rangle`, meaning: s("step"), unit: "1" },
          { tex: "a", meaning: s("a"), unit: "1" },
          sides,
        ]}
      />
      <Equation
        tex={String.raw`P_{\text{meet}} = \frac{1}{s} = \frac{1}{6}`}
        reads={t("experiments.snake.model.hop")}
        symbols={[{ tex: String.raw`P_{\text{meet}}`, meaning: s("hop"), unit: "1" }, sides]}
      />
      <Equation
        tex={String.raw`u_n = \frac{1}{s} \sum_{a=1}^{s} u_{n-a} \;\longrightarrow\; \frac{1}{\langle a \rangle} = \frac{2}{7}`}
        reads={t("experiments.snake.model.landing")}
        symbols={[
          { tex: "u_n", meaning: s("u"), unit: "1" },
          { tex: "n", meaning: s("n"), unit: "1" },
          sides,
          { tex: String.raw`\langle a \rangle`, meaning: s("step"), unit: "1" },
        ]}
      />
      <p>{t("experiments.snake.model.numbers")}</p>
      <Equation
        tex={String.raw`q_N \approx C\,e^{-\alpha N}, \qquad \frac{q_{N+1}}{q_N} \to e^{-\alpha} = 0.908`}
        reads={t("experiments.snake.model.fade")}
        symbols={[
          { tex: "q_N", meaning: s("q"), unit: "1" },
          { tex: "N", meaning: s("N"), unit: "1" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/die" },
          { tex: "C", meaning: s("C"), unit: "1" },
        ]}
      />
    </>
  );
}

function SnakeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.snake.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q(d, m) = \frac{1}{s} \Bigl[ \sum_{a < d} q(d - a,\, m) + \sum_{\substack{a > d \\ a - d \le m}} q(a - d,\, m - a + d) + \#\{a : a - d > m\} \Bigr]`}
        reads={c("chain")}
        symbols={[
          { tex: "q(d, m)", meaning: c("q"), unit: "1" },
          { tex: "d", meaning: c("d"), unit: "1" },
          { tex: "m", meaning: c("m"), unit: "1" },
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "s", meaning: c("s"), unit: "1" },
        ]}
      />
      <p>{c("many")}</p>
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a_i = \lfloor s\,u_i \rfloor + 1`}
        reads={c("face")}
        symbols={[
          { tex: "a_i", meaning: c("ai"), unit: "1" },
          { tex: "u_i", meaning: c("ui"), unit: "1" },
          { tex: "s", meaning: c("s"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function SnakeTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dice, sides } = build;
  const misses = useMemo(() => DICE.map((s) => magicianMisses(s, MOST_ON_PAGE)), []);
  const rate = fade(sides);
  const rows = useMemo(
    () =>
      Array.from({ length: MOST_ON_PAGE - DICE[0] + 1 }, (_, k) => {
        const n = DICE[0] + k;
        const row: Record<string, number | undefined> = { x: n };
        DICE.forEach((s, j) => {
          row[`d${s}`] = n >= s ? Math.log10(Math.max(misses[j][n - s], 1e-16)) : undefined;
        });
        return row;
      }),
    [misses],
  );
  const here = misses[DICE.indexOf(sides as (typeof DICE)[number])];
  const series = DICE.map((s, j) => ({
    key: `d${s}`,
    label: t("experiments.snake.change.die_option", { sides: s }),
    color: hue(j + 1),
  }));
  return (
    <>
      <p>{t("experiments.snake.sweet.trick")}</p>
      <Figures
        tiles={[
          {
            key: "magician",
            label: t("experiments.snake.sweet.magician"),
            value: 100 * (1 - here[dice - sides]),
            digits: 2,
          },
          {
            key: "landing",
            label: t("experiments.snake.sweet.landing"),
            value: 100 * landing(dice, sides),
            digits: 1,
          },
          { key: "factor", label: t("experiments.snake.sweet.factor"), value: Math.exp(-rate), digits: 3 },
          { key: "halving", label: t("experiments.snake.sweet.halving"), value: Math.LN2 / rate, digits: 1 },
        ]}
      />
      <p>{t("experiments.snake.sweet.cards")}</p>
      <p className="text-sm text-secondary">{t("experiments.snake.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "y", title: t("experiments.snake.sweet.misses"), locale: locale })]}
        x={{ key: "x", title: t("experiments.snake.length.dice"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p>{t("experiments.snake.sweet.halves")}</p>
      <p>{t("experiments.snake.sweet.last")}</p>
    </>
  );
}
