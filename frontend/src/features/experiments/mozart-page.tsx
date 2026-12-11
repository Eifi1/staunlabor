import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Play, Shuffle, Square } from "lucide-react";
import { Button, formatPowerOfTen, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useNotes, type Tone } from "./mozart-sound";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BARS,
  COLUMNS,
  HIGHEST,
  LOWEST,
  MOST_WALTZES,
  PART,
  SECOND_ENDING,
  SIXTEENTHS,
  TABLE,
  different,
  hz,
  likeliest,
  naive,
  notes,
  parse,
  sameChance,
  tally,
  throws,
  waltz,
  waltzChance,
  waltzes,
  ways,
  type Throw,
} from "./simulate/mozart";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What "+10 waltzes" throws: enough for the tally to take its shape. */
const BATCH = 10;

/** The table's columns by the print's letters, each part's A to H. */
const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
const SUMS = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => LOWEST + i);

/** The drawing of the table: the two dice above it, then the two parts' tables
 *  side by side, a cell for each bar, the sums down both sides. */
const VIEW = { width: 360, height: 250 } as const;
const DIE = { size: 40, top: 6, first: 106, second: 158, sum: 212 } as const;
const GRID = { left: 16, second: 188, top: 88, w: 20, h: 14, letters: 80, titles: 66 } as const;

/** The waltz as a roll of notes: sixteen bars across, the keys from the bass's
 *  low C to the treble's high E, a row each. */
const ROLL = { width: 360, height: 144, left: 6, right: 354, top: 14, key: 2.3, low: 36, high: 88 } as const;
const BAR_W = (ROLL.right - ROLL.left) / COLUMNS;

const PICK_HUE = 2;
const TREBLE_HUE = 0;
const BASS_HUE = 3;
const CURSOR_HUE = 1;
const EXPECTED_HUE = 4;

/** The preview: a throw every so many seconds, a waltz's sixteen, held a
 *  moment, then the next seed's; its first frame some throws in. */
const PREVIEW_THROW_S = 0.35;
const PREVIEW_HOLD_S = 1.6;
const PREVIEW_START_S = 6 * PREVIEW_THROW_S + 0.05;

/** Where a face's pips sit, in its half size. */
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

const SECOND_BASS = parse(SECOND_ENDING).bass;

/** The sums of throws. */
const sumsOf = (thrown: readonly Throw[]) => thrown.map((t) => t.first + t.second);

/** The run: waltz `index` from the seed `first + index`, `thrown` of its
 *  sixteen throws made, every earlier waltz thrown whole. */
interface Run {
  first: number;
  index: number;
  thrown: number;
}

/**
 * Mozart's dice game (`experiments.mozart`): two dice thrown sixteen times
 * pick a bar in each column of the table, and the bars are played as a waltz;
 * the throws from the seeded generator of the browser port
 * (`simulate/mozart.ts`, held to the engine by `simulate.test.ts`), the
 * tally of every sum against its chance, the count of different waltzes.
 * No route; the sound is the page's own (`mozart-sound.ts`), off until asked.
 */
export function MozartPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mozart;
  const [firstHere, setFirst] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [thrown, setThrown] = useState(0);
  const held = useHeld();
  const first = firstHere ?? data?.seed ?? 0;
  // A check case's "Set it up": its seed and a run of whole waltzes. A case is
  // an answer asked for, so the held one comes out with it.
  useCheckSetting("mozart", (setting) => {
    if (!data) return false;
    const many = Math.round(settingNumber(setting, "waltzes", 1));
    setFirst(Math.round(settingNumber(setting, "seed", first)) >>> 0);
    setIndex(Math.min(MOST_WALTZES, Math.max(1, many)) - 1);
    setThrown(COLUMNS);
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="mozart"
      atTheExhibit={
        <>
          <p>{t("experiments.mozart.at.game")}</p>
          <p>{t("experiments.mozart.at.print")}</p>
          <p>{t("experiments.mozart.at.seven")}</p>
        </>
      }
      whatHappens={<MozartModel />}
      computed={<MozartComputed />}
      sweetSpot={<MozartTrick />}
    >
      {defaults.isPending || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MozartPlay
          run={{ first, index, thrown }}
          start={data.seed}
          barS={data.bar_s}
          held={held}
          onRun={(next) => {
            setFirst(next.first);
            setIndex(next.index);
            setThrown(next.thrown);
            if (next.thrown === COLUMNS) held.show();
          }}
        />
      )}
    </ExhibitFrame>
  );
}

/** Waltz after waltz at the table, a throw at a time, each from the next seed. */
export function MozartPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mozart;
  return data ? <MozartPreviewPlay seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function MozartPreviewPlay({ seed, paused }: { seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const loop = COLUMNS * PREVIEW_THROW_S + PREVIEW_HOLD_S;
  const round = Math.floor(time / loop);
  const count = Math.min(COLUMNS, Math.floor((time - round * loop) / PREVIEW_THROW_S));
  const all = useMemo(() => throws((seed + round) >>> 0), [seed, round]);
  return <TableView thrown={all.slice(0, count)} />;
}

/** A die's face, `size` across, centred on the origin. */
function Face({ face, size }: { face: number; size: number }) {
  return (
    <>
      {PIPS[face].map(([x, y], k) => (
        <circle key={k} cx={x * size * 0.27} cy={y * size * 0.27} r={size * 0.09} fill="currentColor" />
      ))}
    </>
  );
}

/** The table: the latest throw's two dice and their sum above; each part's
 *  columns A to H, a row for each sum, the bar every thrown column took lit,
 *  the latest the strongest, the next column's letter marked. */
function TableView({ thrown }: { thrown: readonly Throw[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const sums = sumsOf(thrown);
  const last = thrown.length > 0 ? thrown[thrown.length - 1] : null;
  const pick = hue(PICK_HUE);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mozart.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {[DIE.first, DIE.second].map((x, k) => (
        <g key={k}>
          <rect
            x={x}
            y={DIE.top}
            width={DIE.size}
            height={DIE.size}
            rx={7}
            fill="var(--bg-surface)"
            stroke="currentColor"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <g transform={`translate(${x + DIE.size / 2} ${DIE.top + DIE.size / 2})`}>
            {last ? (
              <Face face={k === 0 ? last.first : last.second} size={DIE.size} />
            ) : (
              <text textAnchor="middle" dominantBaseline="central" fontSize={18} className="fill-current">
                ?
              </text>
            )}
          </g>
        </g>
      ))}
      <text
        x={DIE.sum}
        y={DIE.top + DIE.size / 2}
        dominantBaseline="central"
        fontSize={20}
        className="fill-current font-semibold text-primary"
      >
        {last ? `= ${last.first + last.second}` : ""}
      </text>
      {[0, 1].map((part) => {
        const x0 = part === 0 ? GRID.left : GRID.second;
        return (
          <g key={part}>
            <text
              x={x0 + (GRID.w * PART) / 2}
              y={GRID.titles}
              textAnchor="middle"
              fontSize={10}
              className="fill-current"
            >
              {t(part === 0 ? "experiments.mozart.first_part" : "experiments.mozart.second_part")}
            </text>
            {LETTERS.map((letter, k) => {
              const column = part * PART + k;
              const next = column === sums.length;
              return (
                <text
                  key={letter}
                  x={x0 + (k + 0.5) * GRID.w}
                  y={GRID.letters}
                  textAnchor="middle"
                  fontSize={10}
                  fill={next ? pick : "currentColor"}
                  fontWeight={next ? 700 : 400}
                >
                  {letter}
                </text>
              );
            })}
            {SUMS.map((total, r) =>
              LETTERS.map((_, k) => {
                const column = part * PART + k;
                const lit = sums[column] === total;
                const latest = lit && column === sums.length - 1;
                const x = x0 + k * GRID.w;
                const y = GRID.top + r * GRID.h;
                return (
                  <g key={`${total}-${k}`}>
                    <rect
                      x={x + 0.5}
                      y={y + 0.5}
                      width={GRID.w - 1}
                      height={GRID.h - 1}
                      rx={2}
                      fill={lit ? pick : "var(--bg-surface)"}
                      fillOpacity={lit ? (latest ? 0.8 : 0.35) : 1}
                      stroke={lit ? pick : "currentColor"}
                      strokeOpacity={lit ? 1 : 0.25}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={x + GRID.w / 2}
                      y={y + GRID.h / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9}
                      fontWeight={lit ? 700 : 400}
                      className="fill-current"
                    >
                      {TABLE[r][column]}
                    </text>
                  </g>
                );
              }),
            )}
          </g>
        );
      })}
      {SUMS.map((total, r) => (
        <g key={total} className="fill-current" fontSize={9}>
          <text x={GRID.left / 2} y={GRID.top + (r + 0.5) * GRID.h} textAnchor="middle" dominantBaseline="central">
            {total}
          </text>
          <text
            x={GRID.second + PART * GRID.w + (VIEW.width - GRID.second - PART * GRID.w) / 2}
            y={GRID.top + (r + 0.5) * GRID.h}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {total}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Which of the sixteen bars the waltz is in at `time`, and how far into it:
 *  the first part twice, then the second. */
function placeOf(time: number, barS: number): { column: number; within: number } | null {
  const k = Math.floor(time / barS);
  if (k < 0 || k >= 3 * PART) return null;
  return { column: k < PART ? k : k < 2 * PART ? k - PART : k - PART, within: time / barS - k };
}

/** The waltz as a roll: a row for each key, a bar for each note, the treble
 *  and the bass in two colours; the eighth bar's second ending's bass hollow;
 *  the bars not yet thrown empty; while it plays, a line where it is. */
function RollView({ bars, place }: { bars: readonly number[]; place: { column: number; within: number } | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (key: number) => ROLL.top + (ROLL.high - key) * ROLL.key;
  const x = (column: number, sixteenth: number) => ROLL.left + (column + sixteenth / SIXTEENTHS) * BAR_W;
  const note = (column: number, onset: number, length: number, key: number, colour: string, hollow = false) => (
    <rect
      key={`${column}-${onset}-${key}-${hollow ? "h" : "f"}`}
      x={x(column, onset) + 0.4}
      y={y(key) - ROLL.key / 2}
      width={Math.max(1, (length / SIXTEENTHS) * BAR_W - 0.8)}
      height={ROLL.key}
      rx={0.8}
      fill={hollow ? "none" : colour}
      stroke={colour}
      strokeWidth={hollow ? 0.8 : 0}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${ROLL.width} ${ROLL.height}`}
      role="img"
      aria-label={t("experiments.mozart.roll", { bars: bars.length })}
      className={`select-none ${VIEW_FRAME}`}
    >
      <line
        x1={ROLL.left}
        x2={ROLL.right}
        y1={y(60)}
        y2={y(60)}
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeDasharray="2 3"
        vectorEffect="non-scaling-stroke"
      />
      {place && (
        <rect
          x={x(place.column, 0)}
          y={ROLL.top - 4}
          width={BAR_W}
          height={ROLL.height - ROLL.top}
          fill={hue(CURSOR_HUE)}
          fillOpacity={0.12}
        />
      )}
      {Array.from({ length: COLUMNS + 1 }, (_, k) => (
        <line
          key={k}
          x1={x(k, 0)}
          x2={x(k, 0)}
          y1={ROLL.top - 4}
          y2={ROLL.height - 2}
          stroke="currentColor"
          strokeOpacity={k === PART ? 0.9 : 0.3}
          strokeWidth={k === PART ? 2 : 1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {bars.map((number, column) => (
        <g key={column}>
          <text x={x(column, SIXTEENTHS / 2)} y={9} textAnchor="middle" fontSize={7} className="fill-current">
            {number}
          </text>
          {BARS[number].treble.map((n) => note(column, n.onset, n.length, n.key, hue(TREBLE_HUE)))}
          {BARS[number].bass.map((n) => note(column, n.onset, n.length, n.key, hue(BASS_HUE)))}
          {column === PART - 1 && SECOND_BASS.map((n) => note(column, n.onset, n.length, n.key, hue(BASS_HUE), true))}
        </g>
      ))}
      {place && (
        <line
          x1={x(place.column, place.within * SIXTEENTHS)}
          x2={x(place.column, place.within * SIXTEENTHS)}
          y1={ROLL.top - 4}
          y2={ROLL.height - 2}
          stroke={hue(CURSOR_HUE)}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

function MozartPlay({
  run,
  start,
  barS,
  held,
  onRun,
}: {
  run: Run;
  /** The exhibit's first seed: the caption counts the waltzes from it. */
  start: number;
  barS: number;
  held: Held;
  onRun: (next: Run) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const [time, setTime] = useState(0);

  const seed = (run.first + run.index) >>> 0;
  const all = useMemo(() => throws(seed), [seed]);
  const thrown = all.slice(0, run.thrown);
  const sums = sumsOf(thrown);
  const bars = waltz(sums);
  const done = run.thrown === COLUMNS;
  // Every earlier waltz whole (up to a thousand of them: kept), and this one
  // as far as it is thrown.
  const before = useMemo(
    () => (run.index > 0 ? tally(run.first, run.index) : SUMS.map(() => 0)),
    [run.first, run.index],
  );
  const counts = before.map((n, k) => n + sums.filter((s) => s === LOWEST + k).length);
  const total = COLUMNS * run.index + run.thrown;

  // The notes once the waltz is whole, on the page's clock.
  const tones: Tone[] = useMemo(
    () =>
      done
        ? notes(waltz(sumsOf(throws(seed)))).map((n) => ({
            startS: (n.start * barS) / SIXTEENTHS,
            lengthS: (n.length * barS) / SIXTEENTHS,
            hz: hz(n.key),
          }))
        : [],
    [done, seed, barS],
  );
  const length = 3 * PART * barS;
  const sound = useNotes(soundOn, volume / 100, playing, time, tones);
  useFrameLoop(playing, (dt) => {
    clock.current += dt;
    if (clock.current >= length) {
      clock.current = 0;
      setPlaying(false);
      setTime(0);
      return;
    }
    setTime(clock.current);
  });
  const stop = () => {
    clock.current = 0;
    setPlaying(false);
    setTime(0);
  };
  const go = (next: Run) => {
    stop();
    onRun(next);
  };

  const status =
    run.thrown === 0
      ? t("experiments.mozart.play.waiting")
      : t(run.thrown <= PART ? "experiments.mozart.play.status_first" : "experiments.mozart.play.status_second", {
          throw: run.thrown,
          a: thrown[run.thrown - 1].first,
          b: thrown[run.thrown - 1].second,
          sum: sums[run.thrown - 1],
          letter: LETTERS[(run.thrown - 1) % PART],
          bar: bars[run.thrown - 1],
        });

  const chartRows = SUMS.map((s, k) => ({
    sum: String(s),
    thrown: counts[k],
    expected: (total * ways(s)) / 36,
  }));

  return (
    <WidgetCard
      title={t("experiments.mozart.play.title")}
      hint={t("experiments.mozart.play.hint")}
      actions={
        <>
          <Button size="sm" disabled={done} onClick={() => go({ ...run, thrown: run.thrown + 1 })}>
            {t("experiments.mozart.play.one")}
          </Button>
          <Button size="sm" variant="secondary" disabled={done} onClick={() => go({ ...run, thrown: COLUMNS })}>
            {t("experiments.mozart.play.all")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={!done || run.index + 1 >= MOST_WALTZES}
            onClick={() => go({ ...run, index: run.index + 1, thrown: 0 })}
          >
            <Shuffle className="size-4" aria-hidden />
            {t("experiments.mozart.play.new")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={run.index + 1 >= MOST_WALTZES}
            aria-label={t("experiments.mozart.play.batch_label", { n: BATCH })}
            onClick={() =>
              go({
                ...run,
                index: Math.min(MOST_WALTZES - 1, run.index + (done ? BATCH : BATCH - 1)),
                thrown: COLUMNS,
              })
            }
          >
            {t("experiments.mozart.play.batch", { n: BATCH })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TableView thrown={thrown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mozart.play.caption", {
                waltz: (((seed - start) >>> 0) + 1).toLocaleString(locale),
              })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <figure className="space-y-1">
            <RollView bars={bars} place={playing ? placeOf(time, barS) : null} />
            <figcaption className="text-center text-caption text-muted">{t("experiments.mozart.play.roll")}</figcaption>
          </figure>
          {done && (
            <p className="text-sm text-secondary">
              {t("experiments.mozart.play.chance", {
                chance: formatPowerOfTen(waltzChance(sums), { locale }),
              })}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <Button
            size="sm"
            variant={playing ? "secondary" : undefined}
            disabled={!done}
            onClick={() => (playing ? stop() : setPlaying(true))}
          >
            {playing ? <Square className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {t(playing ? "experiments.mozart.play.stop" : "experiments.mozart.play.listen")}
          </Button>
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={sound.available}
            hint={t("experiments.mozart.play.sound_hint", { seconds: formatNumber(length, 0, locale) })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.mozart.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              { key: "throws", label: t("experiments.mozart.figures.throws"), value: total, digits: 0 },
              {
                key: "waltzes",
                label: t("experiments.mozart.figures.waltzes"),
                value: run.index + (done ? 1 : 0),
                digits: 0,
              },
              {
                key: "sevens",
                label: t("experiments.mozart.figures.sevens"),
                value: total > 0 ? (100 * counts[7 - LOWEST]) / total : null,
                digits: 1,
              },
              {
                key: "seven",
                label: t("experiments.mozart.figures.seven"),
                value: (100 * ways(7)) / 36,
                digits: 1,
                held: !held.shown,
              },
              {
                key: "different",
                label: t("experiments.mozart.figures.different"),
                value: waltzes(),
                digits: 0,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">
              {t("experiments.mozart.play.answer", {
                count: formatNumber(waltzes(), 0, locale),
                naive: formatPowerOfTen(naive(), { locale, digits: 2 }),
              })}
            </p>
          </HeldAnswer>
        </div>
      </div>
      <p className="text-sm text-secondary">{t("experiments.mozart.chart.hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "thrown", label: t("experiments.mozart.chart.thrown"), color: hue(PICK_HUE), type: "bar" },
          ...(held.shown
            ? [
                {
                  key: "expected",
                  label: t("experiments.mozart.chart.expected"),
                  color: hue(EXPECTED_HUE),
                  dashed: true,
                  dot: true,
                  curve: "linear" as const,
                },
              ]
            : []),
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.mozart.chart.count"),
            // A few throws give the axis half steps: written, not rounded onto their neighbours.
            format: (v) => formatNumber(v, Number.isInteger(v) ? 0 : 1, locale),
            includeZero: true,
          },
        ]}
        x={{ type: "category", key: "sum", title: t("experiments.mozart.chart.sum") }}
      />
    </WidgetCard>
  );
}

function MozartModel() {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.mozart.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.mozart.model.intro")}</p>
      <Equation
        tex={String.raw`P(S) = \frac{\min(S - 1,\; 13 - S)}{36}, \qquad P(7) = \tfrac{6}{36}, \quad P(2) = P(12) = \tfrac{1}{36}`}
        reads={t("experiments.mozart.model.sum")}
        symbols={[
          { tex: "P(S)", meaning: s("p"), unit: "1" },
          { tex: "S", meaning: s("s"), unit: "1" },
        ]}
      />
      <p>{t("experiments.mozart.model.columns")}</p>
      <Equation
        tex={String.raw`N = \prod_{k=1}^{16} n_k = 11^{14} \cdot 1 \cdot 2 = 759\,499\,667\,166\,482 \;<\; 11^{16}`}
        reads={t("experiments.mozart.model.count")}
        symbols={[
          { tex: "N", meaning: s("n"), unit: "1" },
          { tex: "n_k", meaning: s("nk"), unit: "1" },
        ]}
      />
      <p>{t("experiments.mozart.model.likely")}</p>
      <Equation
        tex={String.raw`P_{\max} = \left(\tfrac{6}{36}\right)^{14} \cdot 1 \cdot \tfrac{34}{36}`}
        reads={t("experiments.mozart.model.likeliest", {
          chance: formatPowerOfTen(likeliest().chance, { locale }),
        })}
        symbols={[{ tex: String.raw`P_{\max}`, meaning: s("pmax"), unit: "1" }]}
      />
      <Equation
        tex={String.raw`P_{=} = \prod_{k=1}^{16} \sum_{g} p_{k,g}^{2} = \left(\tfrac{146}{1296}\right)^{14} \cdot 1 \cdot \tfrac{34^2 + 2^2}{36^2}`}
        reads={t("experiments.mozart.model.same", {
          chance: formatPowerOfTen(sameChance(), { locale }),
          one_in: formatPowerOfTen(1 / sameChance(), { locale }),
        })}
        symbols={[
          { tex: "P_{=}", meaning: s("psame"), unit: "1" },
          { tex: "p_{k,g}", meaning: s("pkg"), unit: "1" },
        ]}
      />
      <p>{t("experiments.mozart.model.unheard")}</p>
    </>
  );
}

function MozartComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mozart.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a = \lfloor 6u \rfloor + 1`}
        reads={c("face")}
        symbols={[
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
        ]}
      />
      <p>{c("notes")}</p>
      <Equation
        tex={String.raw`f = 440\ \text{Hz} \cdot 2^{(k - 69)/12}`}
        reads={c("pitch")}
        symbols={[
          { tex: "f", meaning: c("f"), unit: "Hz" },
          { tex: "k", meaning: c("k"), unit: "1" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("source")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The sixteen columns, each with how many different bars it offers. */
function ColumnsStrip() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const counts = useMemo(() => Array.from({ length: COLUMNS }, (_, column) => different(column)), []);
  const w = 21;
  return (
    <svg
      viewBox={`0 0 ${COLUMNS * w + 12} 52`}
      role="img"
      aria-label={t("experiments.mozart.sweet.strip")}
      className={`mx-auto max-w-xl select-none ${VIEW_FRAME}`}
    >
      {counts.map((n, column) => {
        const few = n < 11;
        const x = 6 + column * w;
        return (
          <g key={column}>
            <text x={x + w / 2} y={14} textAnchor="middle" fontSize={8} className="fill-current">
              {LETTERS[column % PART]}
            </text>
            <rect
              x={x + 1}
              y={20}
              width={w - 2}
              height={22}
              rx={3}
              fill={few ? hue(PICK_HUE) : "var(--bg-surface)"}
              fillOpacity={few ? 0.6 : 1}
              stroke={few ? hue(PICK_HUE) : "currentColor"}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={x + w / 2}
              y={31}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={10}
              fontWeight={few ? 700 : 400}
              className="fill-current"
            >
              {n}
            </text>
          </g>
        );
      })}
      <line
        x1={6 + PART * w}
        x2={6 + PART * w}
        y1={4}
        y2={48}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function MozartTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <p>{t("experiments.mozart.sweet.columns")}</p>
      <p className="text-sm text-secondary">{t("experiments.mozart.sweet.strip_hint")}</p>
      <ColumnsStrip />
      <p>
        {t("experiments.mozart.sweet.dice", {
          likeliest: formatPowerOfTen(likeliest().chance, { locale }),
          same: formatPowerOfTen(sameChance(), { locale }),
        })}
      </p>
    </>
  );
}
