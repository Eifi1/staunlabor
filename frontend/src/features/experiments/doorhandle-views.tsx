/**
 * The drawings of the door handle's page: `WalkScene` (the walk over the carpet up to the door), `SparkView` (finger and handle,
 * enlarged), `VoltageChart` (the body's voltage over the steps), and for the trick `CurrentChart` (the shock over a microsecond)
 * and `ChargeLadder` (its charge beside others).
 *
 * Apart from `doorhandle-page.tsx` (the size limits): the page holds the state and the play, `doorhandle-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/doorhandle.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FELT_UC, STEP_S, STEPS, currentA, figures, voltageKv, type Walk } from "./simulate/doorhandle";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** After the last step: the hand reaches out for so long, the spark stands, the finger closes in, all rests. Seconds; the real
 *  spark is over within a microsecond. */
const REACH_S = 1;
const SPARK_S = 0.25;
const CLOSE_S = 0.35;
const REST_S = 0.9;
/** How far from the handle the drawn finger starts, mm. */
const FROM_MM = 8;

/** When the spark jumps, and when the run is over, s after the first step. */
export const sparkS = (walk: Walk) => walk.steps * STEP_S + REACH_S;
export const endS = (walk: Walk) => sparkS(walk) + SPARK_S + CLOSE_S + REST_S;

/** What the drawings show at one moment of the run. */
interface Moment {
  /** Steps taken, with the part of the one under way. */
  steps: number;
  /** How far the hand has reached out, 0 to 1. */
  reach: number;
  kv: number;
  distance_mm: number;
  lit: boolean;
}

function momentOf(walk: Walk, at: number): Moment {
  const { voltage_kv, gap_mm } = figures(walk);
  const spark = sparkS(walk);
  const walking = Math.min(at, walk.steps * STEP_S);
  const reach = Math.min(1, Math.max(0, at - walk.steps * STEP_S) / REACH_S);
  const met = at >= spark;
  const closed = Math.min(1, Math.max(0, at - spark - SPARK_S) / CLOSE_S);
  return {
    steps: walking / STEP_S,
    reach,
    // Until the spark the voltage stands as at the last step; the spark, or the touch, takes it away.
    kv: at < spark + SPARK_S ? (reach > 0 ? voltage_kv : voltageKv(walk, walking)) : 0,
    distance_mm: met ? gap_mm * (1 - closed) : FROM_MM + (gap_mm - FROM_MM) * reach,
    lit: gap_mm > 0 && met && at < spark + SPARK_S,
  };
}

/** A voltage in volts below a kilovolt, in kilovolts above, its unit after a hard space. */
export function voltText(kv: number, locale: string): string {
  return kv < 0.9995 ? `${formatNumber(1000 * kv, 0, locale)}\u00a0V` : `${formatNumber(kv, 1, locale)}\u00a0kV`;
}

const SCENE = { width: 360, height: 222, floor: 188, from: 42, to: 250, door: 306, knob: 122 } as const;
/** Where the charges sit about the body, from its middle; the first ones show first. */
const CHARGES: readonly Point[] = [
  [-16, 96],
  [16, 90],
  [-17, 128],
  [17, 140],
  [-15, 72],
  [15, 66],
  [-20, 112],
  [-18, 146],
];
/** So many kilovolts a drawn charge. */
const KV_A_CHARGE = 1.5;

/** The walker: legs that swing with the steps, an arm that reaches for the handle. */
function Walker({ moment, x }: { moment: Moment; x: number }) {
  const { floor, door, knob } = SCENE;
  const { steps, reach, distance_mm } = moment;
  const swing = reach > 0 ? 9 : 5 + 12 * Math.abs(Math.cos(Math.PI * steps));
  const rest: Point = [x + 9, 134];
  const hand: Point = [door - 12 - Math.min(8, distance_mm) * 1.6, knob];
  const at: Point = [rest[0] + (hand[0] - rest[0]) * reach, rest[1] + (hand[1] - rest[1]) * reach];
  const elbow: Point = [(x + at[0]) / 2 + 2, (92 + at[1]) / 2 + 6 * (1 - reach)];
  return (
    <g stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <circle cx={x} cy={66} r={10} strokeWidth={3} />
      <line x1={x} y1={80} x2={x} y2={136} />
      <line x1={x} y1={136} x2={x + swing} y2={floor - 6} />
      <line x1={x} y1={136} x2={x - swing} y2={floor - 6} />
      <polyline points={path([[x, 92], elbow, at])} data-testid={reach === 1 ? "at-the-door" : "on-the-way"} />
    </g>
  );
}

/** Someone walks over a carpet to a door; `at` is the run's time in seconds. */
export function WalkScene({ walk, at }: { walk: Walk; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, floor, from, to, door, knob } = SCENE;
  const moment = momentOf(walk, at);
  const x = from + ((to - from) * moment.steps) / walk.steps;
  const taken = Math.floor(moment.steps + 1e-9);
  const shown = Math.min(CHARGES.length, Math.round(moment.kv / KV_A_CHARGE));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.doorhandle.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={door} y={36} width={46} height={floor - 36} fill="var(--bg-surface)" stroke="currentColor" />
      <line x1={0} y1={floor + 3} x2={width} y2={floor + 3} stroke="currentColor" strokeOpacity={0.6} />
      <circle cx={door + 8} cy={knob} r={4} fill="currentColor" />
      <line
        x1={door + 8}
        y1={knob}
        x2={door - 10}
        y2={knob}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <line
        x1={from - 30}
        y1={floor}
        x2={to + 44}
        y2={floor}
        stroke="currentColor"
        strokeWidth={5}
        strokeOpacity={0.35}
      />
      <Walker moment={moment} x={x} />
      {Array.from({ length: taken }, (_, k) => (
        <circle key={k} cx={from + ((to - from) * (k + 0.5)) / walk.steps} cy={floor} r={2.6} fill={hue(1)} />
      ))}
      {CHARGES.slice(0, shown).map(([dx, y]) => (
        <circle key={`${dx} ${y}`} cx={x + dx} cy={y} r={3.4} fill={hue(0)} data-testid="charge" />
      ))}
      {moment.lit && <circle cx={door - 13} cy={knob} r={9} fill={hue(0)} fillOpacity={0.55} data-testid="spark-far" />}
      <text x={12} y={24} fontSize={14} className="fill-current">
        {voltText(moment.kv, locale)}
      </text>
      <text x={width - 8} y={24} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.doorhandle.scene.step", { n: taken, of: walk.steps })}
      </text>
      <text x={12} y={floor + 24} fontSize={11.5} className="fill-current">
        {t("experiments.doorhandle.scene.carpet")}
      </text>
    </svg>
  );
}

const CLOSE = { width: 360, height: 156, handle: 236, middle: 78, mm: 20 } as const;

/** Finger and handle, twenty units of the drawing to a millimetre, the spark between them while it stands. */
export function SparkView({ walk, at }: { walk: Walk; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, handle, middle, mm } = CLOSE;
  const { distance_mm, lit, reach } = momentOf(walk, at);
  const tip = handle - Math.min(FROM_MM, distance_mm) * mm;
  const zigzag = [0, 0.2, 0.36, 0.55, 0.78, 1].map((share, n): Point => [
    tip + (handle - tip) * share,
    middle + [0, -6, 5, -5, 4, 0][n],
  ]);
  // While the walker is still on the way, the finger waits at the edge: no distance to read.
  const text = reach === 0 || distance_mm < 0.05 ? null : `${formatNumber(distance_mm, 1, locale)}\u00a0mm`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.doorhandle.view_spark")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={12} className="fill-current">
        {t("experiments.doorhandle.scene.finger")}
      </text>
      <text x={width - 8} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.doorhandle.scene.handle")}
      </text>
      <path
        d={`M0,${middle - 26} H${(tip - 26).toFixed(1)} a26,26 0 0 1 0,52 H0 Z`}
        fill="currentColor"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <path
        d={`M${width},${middle - 34} H${handle + 34} a34,34 0 0 0 0,68 H${width} Z`}
        fill="currentColor"
        fillOpacity={0.5}
        stroke="currentColor"
      />
      {lit && (
        <polyline
          points={path(zigzag)}
          fill="none"
          stroke={hue(0)}
          strokeWidth={3}
          strokeLinejoin="round"
          data-testid="spark"
        />
      )}
      {text && (
        <g>
          <line x1={tip} y1={126} x2={handle} y2={126} stroke="currentColor" />
          {[tip, handle].map((x, n) => (
            <line key={n} x1={x} y1={120} x2={x} y2={132} stroke="currentColor" />
          ))}
          <text x={(tip + handle) / 2} y={148} fontSize={12.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      )}
    </svg>
  );
}

/** What the lines of a chart mean: a stroke of each one's colour and its name. */
export function LineKey({ names }: { names: readonly { name: string; colour: string; wide?: boolean }[] }) {
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      {names.map(({ name, colour, wide }) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <svg aria-hidden width={22} height={10} className="shrink-0">
            <line
              x1={0}
              y1={5}
              x2={22}
              y2={5}
              stroke={colour}
              strokeWidth={wide ? 10 : 3}
              strokeOpacity={wide ? 0.3 : 1}
            />
          </svg>
          {name}
        </span>
      ))}
    </span>
  );
}

const CHART = { width: 360, height: 188, left: 36, right: 348, top: 32, foot: 146 } as const;

/** The frame both charts share: what goes up, its three lines, what goes along and its marks. */
function Axes({
  up,
  along,
  ups,
  alongs,
}: {
  up: string;
  along: string;
  ups: readonly number[];
  alongs: readonly number[];
}) {
  const locale = useLocale();
  const { left, right, top, foot } = CHART;
  const most = Math.max(...ups);
  const long = Math.max(...alongs);
  return (
    <g>
      <text x={8} y={17} fontSize={12} className="fill-current">
        {up}
      </text>
      {ups.map((value) => {
        const y = foot - ((foot - top) * value) / most;
        return (
          <g key={value}>
            <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeOpacity={value ? 0.2 : 0.6} />
            <text x={left - 5} y={y + 4} fontSize={11.5} textAnchor="end" className="fill-current">
              {formatNumber(value, 0, locale)}
            </text>
          </g>
        );
      })}
      {alongs.map((value) => (
        <text
          key={value}
          x={left + ((right - left) * value) / long}
          y={foot + 16}
          fontSize={11.5}
          textAnchor={value === long ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={foot + 34} fontSize={12} textAnchor="middle" className="fill-current">
        {along}
      </text>
    </g>
  );
}

const MOST_KV = 20;

/** The body's voltage over the steps, those after the door drawn thin; the band is where a shock begins to be felt. */
export function VoltageChart({ walk, at }: { walk: Walk; at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = CHART;
  const x = (steps: number) => left + ((right - left) * steps) / STEPS[1];
  const y = (kv: number) => foot - ((foot - top) * kv) / MOST_KV;
  const course = (steps: number) =>
    Array.from({ length: 101 }, (_, k): Point => {
      const taken = (steps * k) / 100;
      return [x(taken), y(voltageKv(walk, taken * STEP_S))];
    });
  const [least, sure] = FELT_UC.map((charge) => (1000 * charge) / walk.body_pf);
  const moment = momentOf(walk, at);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.doorhandle.view_voltage")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={y(sure)} width={right - left} height={y(least) - y(sure)} fill={hue(1)} fillOpacity={0.3} />
      <Axes
        up={t("experiments.doorhandle.chart.voltage")}
        along={t("experiments.doorhandle.chart.steps")}
        ups={[0, 10, 20]}
        alongs={[0, 5, 10, 15, 20]}
      />
      <polyline points={path(course(STEPS[1]))} fill="none" stroke={hue(0)} strokeWidth={1.4} strokeOpacity={0.6} />
      <polyline points={path(course(walk.steps))} fill="none" stroke={hue(0)} strokeWidth={3} />
      <line
        x1={x(walk.steps)}
        y1={top}
        x2={x(walk.steps)}
        y2={foot}
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.6}
      />
      <circle cx={x(moment.steps)} cy={y(moment.kv)} r={5} fill={hue(0)} stroke="var(--bg-surface)" />
    </svg>
  );
}

const LAST_NS = 1000;

/** The current of the shock over a microsecond, its surface the charge. */
export function CurrentChart({ walk }: { walk: Walk }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = CHART;
  const course = Array.from({ length: 101 }, (_, k): Point => {
    const ns = LAST_NS * (k / 100) ** 2;
    return [left + ((right - left) * ns) / LAST_NS, foot - ((foot - top) * currentA(walk, ns)) / 8];
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.doorhandle.view_current")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={t("experiments.doorhandle.chart.current")}
        along={t("experiments.doorhandle.chart.ns")}
        ups={[0, 4, 8]}
        alongs={[0, 250, 500, 750, 1000]}
      />
      <polygon points={path([[left, foot], ...course, [right, foot]])} fill={hue(0)} fillOpacity={0.22} />
      <polyline points={path([[left, foot], ...course])} fill="none" stroke={hue(0)} strokeWidth={2.6} />
    </svg>
  );
}

/** The electric fence's pulse on its own page, and the charge from which the model there has fibrillation set in, µC
 *  (`test_experiment_doorhandle.py` holds both to that engine). */
const FENCE_UC = 750;
const LINE_UC = 1000;
const LADDER = { width: 360, height: 196, left: 14, right: 346 } as const;
/** The ladder's ends as powers of ten, µC. */
const ENDS = [-2, 4] as const;

/** Four charges on one axis in powers of ten. */
export function ChargeLadder({ walk }: { walk: Walk }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right } = LADDER;
  const x = (uc: number) => left + ((right - left) * (Math.log10(uc) - ENDS[0])) / (ENDS[1] - ENDS[0]);
  const n = (uc: number, digits: number) => `${formatNumber(uc, digits, locale)}\u00a0µC`;
  const { charge_uc } = figures(walk);
  const rows = [
    {
      key: "felt",
      text: `${formatNumber(FELT_UC[0], 2, locale)}–${n(FELT_UC[1], 2)}`,
      from: FELT_UC[0],
      to: FELT_UC[1],
    },
    { key: "shock", text: n(charge_uc, 1), from: charge_uc, to: charge_uc },
    { key: "fence", text: n(FENCE_UC, 0), from: FENCE_UC, to: FENCE_UC },
    { key: "line", text: n(LINE_UC, 0), from: LINE_UC, to: LINE_UC },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.doorhandle.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, text, from, to }, row) => {
        const y = 20 + 48 * row;
        return (
          <g key={key}>
            <text x={left} y={y} fontSize={12} className="fill-current">
              {t(`experiments.doorhandle.ladder.${key}`)}
            </text>
            <text x={right} y={y} fontSize={12} textAnchor="end" className="fill-current">
              {text}
            </text>
            <line x1={left} y1={y + 14} x2={right} y2={y + 14} stroke="currentColor" strokeOpacity={0.25} />
            <line
              x1={x(from)}
              y1={y + 14}
              x2={x(to) + 0.01}
              y2={y + 14}
              stroke={hue(key === "shock" ? 0 : 1)}
              strokeWidth={11}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
