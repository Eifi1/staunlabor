/**
 * The drawings of the ink in the pipe: `PipeView`, `LossChart`, `EdgeChart`.
 *
 * The page (`inkthread-page.tsx`) holds the state and the play, `inkthread-sections.tsx` the text below it, and this file the drawings.
 * Whether the thread is straight, comes in patches or is torn, and every number, is the port's (`simulate/inkthread.ts`). Where it tears
 * and how it curls is drawn, not reckoned, after what Reynolds wrote down: never near the inlet, and nearer to it the faster.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CALM_BELOW,
  STRAIGHT_BELOW,
  TORN_FROM,
  speedAt,
  straightLoss,
  tornLoss,
  type Flow,
  type Outcome,
} from "./simulate/inkthread";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const INK_HUE = 4;
const TORN_HUE = 3;

/** The scene in its own units: the tank at the left, the pipe with its trumpet, the tap at the right, the scale below. */
const SCENE = { width: 560, height: 244 };
const PIPE = { from: 100, to: 486, axis: 105, half: 27 };
const BAR = { left: 30, width: 500, y: 198, height: 14, low: 50, high: 100000 };
const STRANDS = [0, 1, 2, 3, 4, 5];
const FLECKS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fraction = (v: number) => v - Math.floor(v);
/** From 0 at `from` to 1 at `to`, with a soft start and end. */
function smooth(from: number, to: number, v: number): number {
  const share = clamp((v - from) / (to - from), 0, 1);
  return share * share * (3 - 2 * share);
}

/** How torn the thread is at `u`, the share of the pipe's length: 0 straight, 1 all over the pipe. Patches ride along with the water. */
function tornAt(u: number, way: number, shown: Outcome, speed: number): number {
  if (shown.state === "straight") return 0;
  if (shown.state === "torn") {
    const start = 0.5 + (0.15 * shown.torn_from_m_s) / speed;
    return smooth(start - 0.08, start + 0.1, u);
  }
  const inPatch = fraction((u - way) / 0.36);
  return smooth(0.44, 0.56, u) * (inPatch < 0.55 ? Math.sin((Math.PI * inPatch) / 0.55) : 0);
}

/** A strand's swing, −1 to 1, at `u` when the water has gone `way` lengths of the pipe. */
function swing(strand: number, u: number, way: number): number {
  const slow = Math.sin((13 + 3 * strand) * (u - 0.9 * way) + 1.7 * strand);
  const quick = Math.sin((31 + 5 * strand) * (u - way) + 2.9 * strand);
  const fine = Math.sin((57 + 7 * strand) * (u - 1.1 * way) + 4.1 * strand);
  return 0.5 * slow + 0.3 * quick + 0.2 * fine;
}

/** The thread, torn into strands and a cloud where the water is in eddies, and some flecks that show how the water moves. */
function Ink({ shown, speed, way }: { shown: Outcome; speed: number; way: number }) {
  const hue = useChartHue();
  const length = PIPE.to - PIPE.from;
  const us = Array.from({ length: 98 }, (_, i) => i / 97);
  const wide = us.map((u) => tornAt(u, way, shown, speed) * (PIPE.half - 3));
  const x = (u: number) => (PIPE.from + u * length).toFixed(1);
  const edge = (side: number) => us.map((u, i) => `${x(u)},${(PIPE.axis + side * wide[i]).toFixed(1)}`);
  const strands = shown.state === "straight" ? [0] : STRANDS;
  return (
    <g>
      {FLECKS.map((k) => {
        const u = fraction(0.11 * k + way);
        const own = PIPE.axis + (((k * 5) % 9) - 4) * 5 + (k === 8 ? 12 : 0);
        const y = own + 0.4 * tornAt(u, way, shown, speed) * PIPE.half * swing(k, u, way);
        return <circle key={k} cx={x(u)} cy={clamp(y, 81, 129).toFixed(1)} r={1.8} fill="currentColor" />;
      })}
      {shown.state !== "straight" && (
        <polygon points={[...edge(-1), ...edge(1).reverse()].join(" ")} fill={hue(INK_HUE)} fillOpacity={0.3} />
      )}
      {strands.map((strand) => (
        <polyline
          key={strand}
          points={us.map((u, i) => `${x(u)},${(PIPE.axis + wide[i] * swing(strand, u, way)).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(INK_HUE)}
          strokeWidth={strands.length === 1 ? 3 : 2}
          strokeOpacity={strands.length === 1 ? 1 : 0.7}
        />
      ))}
    </g>
  );
}

/** The scale of the Reynolds number, by powers of ten: where the thread is straight, in patches or torn, and where the water is now. */
function Scale({ reynolds, calm }: { reynolds: number; calm: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (re: number) =>
    BAR.left + (BAR.width * Math.log(clamp(re, BAR.low, BAR.high) / BAR.low)) / Math.log(BAR.high / BAR.low);
  const [low, high] = calm ? [CALM_BELOW, CALM_BELOW] : [STRAIGHT_BELOW, TORN_FROM];
  const here = x(reynolds);
  return (
    <g>
      <rect
        x={BAR.left}
        y={BAR.y}
        width={x(low) - BAR.left}
        height={BAR.height}
        fill={hue(WATER_HUE)}
        fillOpacity={0.5}
      />
      <rect x={x(low)} y={BAR.y} width={x(high) - x(low)} height={BAR.height} fill={hue(TORN_HUE)} fillOpacity={0.35} />
      <rect
        x={x(high)}
        y={BAR.y}
        width={BAR.left + BAR.width - x(high)}
        height={BAR.height}
        fill={hue(TORN_HUE)}
        fillOpacity={0.8}
      />
      <path
        d={`M${here},${BAR.y + BAR.height} V${BAR.y - 2} l-6,-8 h12 l-6,8`}
        fill="currentColor"
        stroke="currentColor"
      />
      <text
        x={clamp(here, 74, 486)}
        y={BAR.y - 15}
        fontSize={15}
        textAnchor="middle"
        className="fill-current tabular-nums"
      >
        {`Re\u00a0=\u00a0${formatNumber(reynolds, 0, locale)}`}
      </text>
      <text x={BAR.left} y={230} fontSize={15} className="fill-current">
        {t("experiments.inkthread.scene.scale")}
      </text>
      {/* The two borders stand 36 apart: one number ends at its border, the other begins there. */}
      <text x={x(low) + 8} y={230} fontSize={15} textAnchor="end" className="fill-current">
        {formatNumber(low, 0, locale)}
      </text>
      {high > low && (
        <text x={x(high) - 8} y={230} fontSize={15} className="fill-current">
          {formatNumber(high, 0, locale)}
        </text>
      )}
    </g>
  );
}

/**
 * Reynolds's tank, cut open: the water runs through a trumpet into the glass pipe and out at the tap; from a thin tube a thread of ink
 * enters in the middle. `way` is how far the water has gone since the start, in lengths of the pipe drawn. Below, the Reynolds number.
 */
export function PipeView({ flow, shown, way }: { flow: Flow; shown: Outcome; way: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { from, to, axis, half } = PIPE;
  const wall = (side: number) =>
    `M74,${axis + side * (half + 17)} Q80,${axis + side * half} ${from},${axis + side * half} H${to}`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.inkthread.view_pipe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={10} y={34} width={82} height={132} fill={hue(WATER_HUE)} fillOpacity={0.16} />
      <path d="M10,20 V166 H92 V132 M92,78 V20" fill="none" stroke="currentColor" strokeWidth={2} />
      <rect x={92} y={axis - half} width={to - 92} height={2 * half} fill={hue(WATER_HUE)} fillOpacity={0.16} />
      <path d={`${wall(-1)} ${wall(1)}`} fill="none" stroke="currentColor" strokeWidth={2} />
      {/* The tap, and the water that leaves it. */}
      <rect x={to} y={axis - half - 4} width={20} height={2 * half + 8} fill="currentColor" fillOpacity={0.5} />
      <path
        d={`M${to + 20},${axis} H524 Q536,${axis} 536,${axis + 14} V166`}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={9}
        strokeOpacity={0.5}
      />
      {/* The ink's thin tube, from above into the trumpet. */}
      <path
        d={`M36,8 V${axis - 8} Q36,${axis} 44,${axis} H68`}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeOpacity={0.6}
      />
      <line x1={68} y1={axis} x2={from} y2={axis} stroke={hue(INK_HUE)} strokeWidth={3} />
      <Ink shown={shown} speed={flow.speed_m_s} way={way} />
      <text x={(from + to) / 2} y={52} fontSize={16} textAnchor="middle" className="fill-current">
        {t(`experiments.inkthread.scene.${shown.state}`)}
      </text>
      <text x={42} y={157} fontSize={15} textAnchor="middle" className="fill-current">
        {`${formatNumber(flow.water_c, 0, locale)}\u00a0°C`}
      </text>
      <Scale reynolds={shown.reynolds} calm={flow.inflow === "calm"} />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 208, left: 40, right: 308, top: 26, base: 170 };
/** The loss chart reaches past the calm inflow's border. */
const CHART_REYNOLDS = 16000;
/** A speed with two digits that count, m/s. */
const speedDigits = (v: number) => (v < 0.1 ? 3 : 2);
const lossDigits = (v: number) => (v < 10 ? 1 : 0);

/** The two axes with the title above the upright one and the name under the other. */
function Axes({ up, along }: { up: string; along: string }) {
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={4} y={14} fontSize={11} className="fill-current">
        {up}
      </text>
      <text x={CHART.right} y={CHART.base + 30} fontSize={11} textAnchor="end" className="fill-current">
        {along}
      </text>
    </g>
  );
}

/**
 * What a metre of the pipe costs in pressure, over the speed: a straight line with the thread straight, a steepening curve in eddies. The
 * lines are full where the water runs so with this inflow, dashed where it would with the other one. The dot is the water now; between
 * the two borders there is no one loss, and a line across the band stands for it.
 */
export function LossChart({ flow, shown }: { flow: Flow; shown: Outcome }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width_mm: width, water_c: water, speed_m_s: now } = flow;
  const last = Math.max(speedAt(CHART_REYNOLDS, width, water), 1.05 * now);
  const most = tornLoss(last, width, water);
  const x = (v: number) => CHART.left + (v / last) * (CHART.right - CHART.left);
  const y = (pa: number) => CHART.base - (pa / most) * (CHART.base - CHART.top);
  const [low, high, calm, mid] = [
    shown.straight_to_m_s,
    shown.torn_from_m_s,
    speedAt(CALM_BELOW, width, water),
    speedAt(TORN_FROM, width, water),
  ];
  const curve = (from: number, to: number) =>
    Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40)
      .map((v) => `${x(v).toFixed(1)},${y(tornLoss(v, width, water)).toFixed(1)}`)
      .join(" ");
  const line = (from: number, to: number) => ({
    x1: x(from),
    y1: y(straightLoss(from, width, water)),
    x2: x(to),
    y2: y(straightLoss(to, width, water)),
  });
  const lean = high > low ? Math.min(6, (x(high) - x(low)) / 2 - 1) : 10;
  const loss = shown.state === "torn" ? shown.torn_pa_m : shown.state === "straight" ? shown.straight_pa_m : null;
  const words = (key: string) => t(`experiments.inkthread.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.inkthread.view_loss")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {high > low && (
        <rect
          x={x(low)}
          y={CHART.top}
          width={x(high) - x(low)}
          height={CHART.base - CHART.top}
          fill={hue(TORN_HUE)}
          fillOpacity={0.18}
        />
      )}
      <line {...line(0.001 * last, low)} stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      {low < calm && <line {...line(low, calm)} stroke={hue(WATER_HUE)} strokeWidth={2} strokeDasharray="4 4" />}
      {mid < high && (
        <polyline points={curve(mid, high)} fill="none" stroke={hue(TORN_HUE)} strokeWidth={2} strokeDasharray="4 4" />
      )}
      <polyline points={curve(high, last)} fill="none" stroke={hue(TORN_HUE)} strokeWidth={2.5} />
      <Axes up={words("up")} along={words("along")} />
      {/* Two borders close together: the lower one's number ends at its mark, the upper one's begins there. */}
      <text x={x(low) + lean} y={CHART.base + 14} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(low, speedDigits(low), locale)}
      </text>
      {high > low && (
        <text x={x(high) - lean} y={CHART.base + 14} fontSize={11} className="fill-current">
          {formatNumber(high, speedDigits(high), locale)}
        </text>
      )}
      <text x={CHART.right} y={CHART.base + 14} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(last, speedDigits(last), locale)}
      </text>
      <text x={CHART.left - 4} y={y(most) + 8} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(most, lossDigits(most), locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base + 4} fontSize={11} textAnchor="end" className="fill-current">
        0
      </text>
      <text
        x={x(0.66 * last)}
        y={y(tornLoss(0.66 * last, width, water)) - 8}
        fontSize={11}
        textAnchor="end"
        className="fill-current"
      >
        {words("torn")}
      </text>
      <text
        x={CHART.right - 4}
        y={y(straightLoss(0.8 * last, width, water)) - 14}
        fontSize={11}
        textAnchor="end"
        className="fill-current"
      >
        {words("straight")}
      </text>
      {loss === null ? (
        <line x1={x(now)} y1={CHART.top} x2={x(now)} y2={CHART.base} stroke="currentColor" strokeWidth={2} />
      ) : (
        <circle cx={x(now)} cy={y(loss)} r={5} fill="currentColor" />
      )}
    </svg>
  );
}

/** The trick's chart runs over the sliders' whole range, by powers of ten, for water of 20 °C. */
const EDGES = { widths: [5, 50], speeds: [0.02, 1], water: 20 } as const;
/** Two pipes to compare, mm: half as wide, twice as fast. */
const PAIR = [10, 20];

/** The speed at which the thread tears over the pipe's width: straight lines of one slope, since only their product counts. */
export function EdgeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [narrow, broad] = EDGES.widths;
  const [slow, fast] = EDGES.speeds;
  const x = (mm: number) =>
    CHART.left + (Math.log(mm / narrow) / Math.log(broad / narrow)) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (Math.log(v / slow) / Math.log(fast / slow)) * (CHART.base - CHART.top);
  const edge = (re: number, mm: number) => speedAt(re, mm, EDGES.water);
  const [low, high] = [STRAIGHT_BELOW, TORN_FROM];
  /** Where the calm inflow's line comes in at the top: the width at which its speed is the chart's last. */
  const calmFrom = edge(CALM_BELOW, 1) / fast;
  const words = (key: string) => t(`experiments.inkthread.edge.${key}`);
  const point = (re: number, mm: number) => `${x(mm).toFixed(1)},${y(edge(re, mm)).toFixed(1)}`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.inkthread.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${point(low, narrow)} ${point(low, broad)} ${CHART.right},${CHART.base} ${CHART.left},${CHART.base}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.18}
      />
      <polygon
        points={`${point(high, narrow)} ${point(high, broad)} ${CHART.right},${CHART.top} ${CHART.left},${CHART.top}`}
        fill={hue(TORN_HUE)}
        fillOpacity={0.18}
      />
      <polyline
        points={`${point(low, narrow)} ${point(low, broad)}`}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.5}
      />
      <polyline
        points={`${point(high, narrow)} ${point(high, broad)}`}
        fill="none"
        stroke={hue(TORN_HUE)}
        strokeWidth={2.5}
      />
      <polyline
        points={`${point(CALM_BELOW, calmFrom)} ${point(CALM_BELOW, broad)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {PAIR.map((mm) => {
        const v = edge(low, mm);
        return (
          <g key={mm}>
            <path
              d={`M${CHART.left},${y(v)} H${x(mm)} V${CHART.base}`}
              fill="none"
              stroke="currentColor"
              strokeDasharray="2 3"
            />
            <circle cx={x(mm)} cy={y(v)} r={4} fill="currentColor" />
            <text x={CHART.left - 4} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
              {formatNumber(v, 2, locale)}
            </text>
          </g>
        );
      })}
      {[narrow, ...PAIR, broad].map((mm) => (
        <text key={mm} x={x(mm)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[slow, fast].map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(v, v < 1 ? 2 : 0, locale)}
        </text>
      ))}
      <Axes up={words("up")} along={words("along")} />
      <text x={CHART.left + 8} y={CHART.base - 10} fontSize={11} className="fill-current">
        {words("straight")}
      </text>
      <text x={205} y={78} fontSize={11} className="fill-current">
        {words("torn")}
      </text>
      <text x={CHART.right - 4} y={CHART.top + 7} fontSize={11} textAnchor="end" className="fill-current">
        {words("calm")}
      </text>
    </svg>
  );
}
