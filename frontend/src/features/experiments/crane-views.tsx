/**
 * The drawings of the page of the crane that leans back when empty: `SceneView`, `LoadChart`, `TrickView`.
 *
 * Apart from `crane-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `crane-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/crane.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARM_M,
  COUNTER_T,
  JIB_ONLY_T,
  LOADS_T,
  REACHES_M,
  TABLE,
  allowedT,
  evenT,
  figures,
  tipsT,
  type Crane,
  type CraneFigures,
} from "./simulate/crane";
import { STAGE, VIEW_FRAME } from "./stage";

const WEIGHT_HUE = 4;
const LOAD_HUE = 2;
const EVEN_HUE = 1;

/** The scene in its own units: 8 to a metre along the jib, the tower's axis, the ground, the jib; the tower is drawn
 *  26 m tall, not 43.5, so that the base is seen. */
const SCENE = { width: 560, height: 330, scale: 8, axis: 126, ground: 300, jib: 90 };
/** The jib's end and the counter-jib's, metres from the axis (the data sheet's 51.5 and 12.6). */
const JIB_M = 51.5;
const TAIL_M = 12.6;
/** How far a crane that has lost its balance is drawn tipped, degrees: the start of its fall. */
const TIPPED_DEG = 5;
/** The base enlarged, bottom right: its frame, its middle, five times the scene's scale, how far off the weight's
 *  arrow is still drawn, metres. */
const INSET = { x: 236, y: 196, width: 312, height: 128, middle: 392, scale: 40, most: 3.4 };

/** A lattice between two heights or places: its two chords are the caller's; here the zigzag in steps of about `step`. */
function zigzag(from: number, to: number, step: number, point: (along: number, side: boolean) => string): string {
  const count = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: count + 1 }, (_, i) => point(from + ((to - from) * i) / count, i % 2 === 0)).join(" ");
}

/** The tower, the jib and the counter-jib, the cab. */
function Frame() {
  const { axis, ground, jib, scale } = SCENE;
  const end = axis + JIB_M * scale;
  const tail = axis - TAIL_M * scale;
  const top = jib - 14;
  return (
    <g stroke="currentColor" fill="none" strokeWidth={1.2}>
      <path d={`M${axis - 5},${ground - 10} V${jib} M${axis + 5},${ground - 10} V${jib}`} strokeWidth={1.8} />
      <polyline points={zigzag(jib, ground - 10, 12, (y, left) => `${axis + (left ? -5 : 5)},${y.toFixed(1)}`)} />
      <path d={`M${axis - 5},${jib} H${end} L${end - 6},${jib - 8} L${axis + 200},${top} H${axis - 5} Z`} />
      <polyline points={zigzag(axis + 5, axis + 200, 12, (x, low) => `${x.toFixed(1)},${low ? jib : top}`)} />
      <polyline points={zigzag(axis + 200, end - 6, 12, (x, low) => `${x.toFixed(1)},${low ? jib : jib - 9}`)} />
      <path d={`M${axis - 5},${jib - 6} H${tail} V${jib} H${axis - 5}`} strokeWidth={1.8} />
      <rect x={axis + 7} y={jib + 3} width={13} height={15} rx={2} className="fill-current" fillOpacity={0.35} />
    </g>
  );
}

/** The trolley, the rope and what hangs on it: a block as large as its mass, or the bare hook. */
function Load({ crane }: { crane: Crane }) {
  const hue = useChartHue();
  const x = SCENE.axis + crane.reach_m * SCENE.scale;
  const y = SCENE.jib;
  const side = crane.load_t > 0 ? 8 + 9 * Math.cbrt(crane.load_t) : 0;
  return (
    <g>
      <rect x={x - 6} y={y + 1} width={12} height={5} className="fill-current" />
      <line x1={x} y1={y + 6} x2={x} y2={y + 36} stroke="currentColor" strokeWidth={1.4} />
      {side > 0 ? (
        <rect x={x - side / 2} y={y + 36} width={side} height={side} fill={hue(LOAD_HUE)} />
      ) : (
        <path d={`M${x},${y + 36} q6,4 0,9 q-5,1 -5,-4`} fill="none" stroke="currentColor" strokeWidth={2} />
      )}
    </g>
  );
}

/** The counterweight's blocks at the counter-jib's end, and the ballast on the base: as tall as they are heavy. */
function Weights({ crane }: { crane: Crane }) {
  const hue = useChartHue();
  const { axis, ground, jib, scale } = SCENE;
  const tall = crane.counter_t * 2.4;
  const heap = crane.ballast_t * 0.6;
  const half = (crane.base_m / 2) * scale;
  const middle = axis - ARM_M * scale;
  return (
    <g>
      {[-8, 0, 8].map((dx) => (
        <rect key={dx} x={middle + dx - 3.6} y={jib + 1} width={7.2} height={tall} fill={hue(WEIGHT_HUE)} />
      ))}
      <rect x={axis - half} y={ground - 10} width={2 * half} height={10} className="fill-current" />
      {[-1, 1].map((side) => (
        <rect
          key={side}
          x={axis + (side < 0 ? -half - 5 : 7)}
          y={ground - 10 - heap}
          width={half - 2}
          height={heap}
          fill={hue(WEIGHT_HUE)}
        />
      ))}
    </g>
  );
}

/** The base enlarged: its two edges, and the whole weight as an arrow where it acts, over the base or beside it. */
function Base({ crane, shown }: { crane: Crane; shown: CraneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.crane.play.${key}`, values);
  const { x, y, width, height, middle, scale, most } = INSET;
  const half = (crane.base_m / 2) * scale;
  const at = middle + Math.min(most, Math.max(-most, shown.offset_m)) * scale;
  const floor = y + 92;
  const tone = hue(shown.stands ? LOAD_HUE : WEIGHT_HUE);
  // On the base the arrow ends at its top; beside it there is nothing to stand on, and it runs to the ground.
  const tip = shown.stands ? floor - 20 : floor;
  const off = { x: formatNumber(Math.abs(shown.offset_m), 2, locale) };
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={6} fill="var(--bg-surface-2)" stroke="currentColor" />
      <text x={x + 8} y={y + 16} fontSize={13} className="fill-current">
        {p("inset")}
      </text>
      <line x1={x + 8} y1={floor} x2={x + width - 8} y2={floor} stroke="currentColor" />
      <rect x={middle - half} y={floor - 20} width={2 * half} height={10} className="fill-current" />
      {[-1, 1].map((side) => {
        const edge = middle + side * half;
        return <path key={side} d={`M${edge},${floor - 10} l-6,10 h12 Z`} className="fill-current" />;
      })}
      <line x1={middle} y1={floor - 44} x2={middle} y2={floor - 22} stroke="currentColor" strokeDasharray="3 3" />
      <line x1={at} y1={y + 26} x2={at} y2={tip - 8} stroke={tone} strokeWidth={4} />
      <path d={`M${at},${tip} l-7,-11 h14 Z`} fill={tone} />
      <text x={x + 8} y={y + height - 10} fontSize={13} className="fill-current">
        {p("rear")}
      </text>
      <text x={x + width - 8} y={y + height - 10} fontSize={13} textAnchor="end" className="fill-current">
        {p("front")}
      </text>
      <text
        x={middle}
        y={y + height - 10}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
      >
        {p("off_middle", off)}
      </text>
    </g>
  );
}

/**
 * The crane from the side, the jib to the right: its counterweight behind, the trolley with the load, the ballast on the
 * base; and beside it the base five times as large, with the whole weight as an arrow where it acts. A crane whose
 * weight is no longer over its base is drawn as it begins to tip over that edge.
 */
export function SceneView({ crane, shown }: { crane: Crane; shown: CraneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const p = (key: string, values: Record<string, string>) => t(`experiments.crane.play.${key}`, values);
  const side = Math.sign(shown.moment_tm);
  const edge = SCENE.axis + side * (crane.base_m / 2) * SCENE.scale;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.crane.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={14} className="fill-current">
        {p("counter_label", { t: n(crane.counter_t, 1) })}
      </text>
      <text x={SCENE.width - 8} y={20} fontSize={14} textAnchor="end" className="fill-current">
        {p("load_label", { t: n(crane.load_t, 2), m: n(crane.reach_m, 1) })}
      </text>
      <line x1={8} y1={SCENE.ground} x2={INSET.x - 12} y2={SCENE.ground} stroke="currentColor" strokeWidth={2} />
      <g
        className="motion-safe:transition-transform motion-safe:duration-700"
        style={{
          transform: `rotate(${shown.stands ? 0 : side * TIPPED_DEG}deg)`,
          transformOrigin: `${edge}px ${SCENE.ground}px`,
        }}
      >
        <Weights crane={crane} />
        <Frame />
        <Load crane={crane} />
      </g>
      <Base crane={crane} shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units, under three lines of legend. */
const CHART = { width: 320, height: 214, left: 26, right: 310, top: 58, base: 184 };

/**
 * The load over the reach: what the load curve allows (with the data sheet's own loads as rings), the load that leaves
 * the tower no moment, and the load that tips the crane, for the reader's counterweight, ballast and base; and where the
 * reader's load hangs.
 */
export function LoadChart({ crane }: { crane: Crane }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.crane.chart.${key}`);
  const x = (m: number) => CHART.left + (m / REACHES_M[1]) * (CHART.right - CHART.left);
  const y = (load: number) => CHART.base - (load / LOADS_T[1]) * (CHART.base - CHART.top);
  const line = (loadAt: (reach: number) => number | null) =>
    Array.from({ length: 239 }, (_, i) => REACHES_M[0] + (i / 238) * (REACHES_M[1] - REACHES_M[0]))
      .map((reach) => [reach, loadAt(reach)] as const)
      .filter((point): point is readonly [number, number] => point[1] !== null && point[1] <= LOADS_T[1])
      .map(([reach, load]) => `${x(reach).toFixed(1)},${y(load).toFixed(1)}`)
      .join(" ");
  const curves = [
    { key: "tips", dash: "2 3", tone: hue(WEIGHT_HUE), points: line((m) => tipsT({ ...crane, reach_m: m })) },
    { key: "allowed", dash: undefined, tone: hue(LOAD_HUE), points: line(allowedT) },
    { key: "even", dash: "7 4", tone: hue(EVEN_HUE), points: line((m) => evenT({ ...crane, reach_m: m })) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crane.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, dash, tone, points }, i) => (
        <g key={key}>
          <line
            x1={26}
            y1={11 + 13 * i}
            x2={50}
            y2={11 + 13 * i}
            stroke={tone}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={56} y={14 + 13 * i} fontSize={9.5} className="fill-current">
            {c(key)}
          </text>
          <polyline points={points} fill="none" stroke={tone} strokeWidth={2} strokeDasharray={dash} />
        </g>
      ))}
      {TABLE.map(([reach, load]) => (
        <circle key={reach} cx={x(reach)} cy={y(load)} r={2.4} fill="none" stroke={hue(LOAD_HUE)} />
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 2, 4, 6, 8].map((load) => (
        <text key={load} x={CHART.left - 5} y={y(load) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(load, 0, locale)}
        </text>
      ))}
      {[10, 20, 30, 40, 50].map((reach) => (
        <text key={reach} x={x(reach)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(reach, 0, locale)}
        </text>
      ))}
      <text x={6} y={CHART.top - 7} fontSize={9} className="fill-current">
        {c("axis_load")}
      </text>
      <text x={CHART.right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_reach")}
      </text>
      <circle cx={x(crane.reach_m)} cy={y(crane.load_t)} r={5} className="fill-current" />
    </svg>
  );
}

/** The trick's drawing in its own units: where no moment is, how far a tonne-metre reaches, a row's height. */
const TRICK = { width: 320, height: 150, zero: 100, scale: 1.12, row: 46, top: 18 };

/**
 * Three counterweights, one under the other: none, as much as the jib alone asks for, and the data sheet's. Each bar runs
 * from the empty crane's moment on the tower to the full one's, to the left backwards, to the right forwards.
 */
export function TrickView({ start }: { start: Crane }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { zero, scale, row, top } = TRICK;
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.crane.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, JIB_ONLY_T, COUNTER_T].map((counter, i) => {
        const { empty_tm, full_tm } = figures({ ...start, counter_t: counter });
        const y = top + i * row;
        const [from, to] = [zero + empty_tm * scale, zero + full_tm * scale];
        return (
          <g key={counter}>
            <text x={10} y={y} fontSize={10.5} className="fill-current">
              {t(`experiments.crane.trick.${["none", "jib", "half"][i]}`, { t: formatNumber(counter, 1, locale) })}
            </text>
            <rect x={from} y={y + 7} width={to - from} height={13} fill={hue(i === 2 ? LOAD_HUE : WEIGHT_HUE)} />
            <line x1={zero} y1={y + 4} x2={zero} y2={y + 23} stroke="currentColor" strokeWidth={1.6} />
            <text x={Math.min(from, zero) - 5} y={y + 17} fontSize={10.5} textAnchor="end" className="fill-current">
              {n(empty_tm)}
            </text>
            <text x={to + 5} y={y + 17} fontSize={10.5} className="fill-current">
              {n(full_tm)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
