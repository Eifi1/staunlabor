/**
 * The drawings of the vocal folds: `FoldView`, the folds cut across from the front; `TraceView`, the last moments of both edges;
 * `LoopChart`, the push on the lower edges over their width. The page (`vocalfolds-page.tsx`) holds the state and the play,
 * `vocalfolds-sections.tsx` the text below it. Every width and pressure is the port's (`simulate/vocalfolds.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PRESSURE_CM, pushCm, widthMm, type Beat, type State, type Throat } from "./simulate/vocalfolds";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const LOWER_HUE = 0;
const UPPER_HUE = 2;
const AIR_HUE = 4;
const TISSUE_HUE = 3;

/** An instant of the run: when, ms, and the widths between the lower and between the upper edges, mm. */
export interface Instant {
  ms: number;
  lower: number;
  upper: number;
}

/** How long a stretch the trace shows, ms. */
export const WINDOW_MS = 30;

/** The cut in its own units: its middle, how high the edges sit, their roundness, and how many units a millimetre is. */
const CUT = { width: 360, height: 300, middle: 180, upper: 128, lower: 176, round: 10, mm: 24, arrow: 46 } as const;

/** One fold, the left one, from the wall to its two edges, which lie at `up` and `low`. */
function foldPath(up: number, low: number): string {
  const { upper, lower, round, height } = CUT;
  const top = `M0,0 H52 V96 Q52,${upper - round} ${up - round},${upper - round} A${round},${round} 0 0 1 ${up},${upper}`;
  return `${top} L${low},${lower} A${round},${round} 0 0 1 ${low - round},${lower + round} Q72,196 72,232 V${height} H0 Z`;
}

/** The two folds from the front: air pressed up from below, the edges where they are now, and the push on the lower ones. */
export function FoldView({ throat, state }: { throat: Throat; state: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lower = widthMm(throat, state[0]);
  const upper = widthMm(throat, state[2]);
  const passage = Math.max(0, Math.min(lower, upper));
  const push = pushCm(throat.pressure_cm, lower, upper);
  // Edges that press on one another are drawn touching.
  const up = CUT.middle - (Math.max(0, upper) / 2) * CUT.mm;
  const low = CUT.middle - (Math.max(0, lower) / 2) * CUT.mm;
  const jet = (passage / 2) * CUT.mm;
  const arrow = (push / PRESSURE_CM[1]) * CUT.arrow;
  const from = low - CUT.round - 5;
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.vocalfolds.view_folds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={CUT.lower}
        width={CUT.width}
        height={CUT.height - CUT.lower}
        fill={hue(AIR_HUE)}
        fillOpacity={0.08 + (0.24 * throat.pressure_cm) / PRESSURE_CM[1]}
      />
      {passage > 0 && (
        <path
          d={`M${CUT.middle - jet},${CUT.lower} V${CUT.upper} L${CUT.middle - jet - 10},34 H${CUT.middle + jet + 10} L${CUT.middle + jet},${CUT.upper} V${CUT.lower} Z`}
          fill={hue(AIR_HUE)}
          fillOpacity={0.45}
        />
      )}
      {["left", "right"].map((side) => (
        <g key={side} transform={side === "right" ? `translate(${CUT.width} 0) scale(-1 1)` : undefined}>
          <path
            data-testid={`fold-${side}`}
            d={foldPath(Number(up.toFixed(2)), Number(low.toFixed(2)))}
            fill={hue(TISSUE_HUE)}
            fillOpacity={0.4}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <circle cx={up - CUT.round} cy={CUT.upper} r={7} fill={hue(UPPER_HUE)} stroke="currentColor" />
          <circle cx={low - CUT.round} cy={CUT.lower} r={7} fill={hue(LOWER_HUE)} stroke="currentColor" />
          {arrow > 3 && (
            <path
              d={`M${from - 5},${CUT.lower} h${-arrow} m7,-6 l-7,6 l7,6`}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
            />
          )}
        </g>
      ))}
      <path d={`M${CUT.middle},262 v-40 m-7,8 l7,-8 l7,8`} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <text x={CUT.middle} y={22} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.vocalfolds.scene.mouth")}
      </text>
      <text x={CUT.middle} y={286} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.vocalfolds.scene.lungs")}
      </text>
      <path d={`M60,58 v8 m0,-4 h${CUT.mm} m0,-4 v8`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={60} y={50} fontSize={13} className="fill-current">
        {`${formatNumber(1, 0, locale)}${NBSP}mm`}
      </text>
    </svg>
  );
}

/** The next round number of millimetres an axis ends at. */
const roundTop = (mm: number) => [0.5, 1, 1.5, 2, 3, 4, 6].find((top) => top >= mm) ?? 8;

const TRACE = { width: 360, height: 226, left: 40, right: 348, top: 34, base: 146, rows: [194, 215] } as const;

/** The widths between the lower and between the upper edges over the last moments, the newest at the right. */
export function TraceView({ trace }: { trace: readonly Instant[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = trace[trace.length - 1]?.ms ?? 0;
  const top = roundTop(Math.max(0, ...trace.map((i) => Math.max(i.lower, i.upper))));
  const x = (ms: number) => TRACE.right - ((now - ms) / WINDOW_MS) * (TRACE.right - TRACE.left);
  const y = (mm: number) => TRACE.base - (Math.max(0, mm) / top) * (TRACE.base - TRACE.top);
  const edges = [
    { key: "lower", color: hue(LOWER_HUE), row: TRACE.rows[0] },
    { key: "upper", color: hue(UPPER_HUE), row: TRACE.rows[1] },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.vocalfolds.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.vocalfolds.scene.width")}
      </text>
      <path
        d={`M${TRACE.left},${TRACE.top} V${TRACE.base} H${TRACE.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {[0, top].map((mm) => (
        <text key={mm} x={TRACE.left - 6} y={y(mm) + 4} fontSize={13} textAnchor="end" className="fill-current">
          {formatNumber(mm, mm === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <text x={TRACE.right} y={TRACE.base + 20} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.vocalfolds.scene.last", { time: `${formatNumber(WINDOW_MS, 0, locale)}${NBSP}ms` })}
      </text>
      {edges.map(({ key, color, row }) => (
        <g key={key}>
          <polyline
            data-testid={`trace-${key}`}
            points={trace.map((i) => `${x(i.ms).toFixed(1)},${y(i[key]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
          />
          <line x1={14} x2={36} y1={row - 5} y2={row - 5} stroke={color} strokeWidth={4} />
          <text x={44} y={row} fontSize={13} className="fill-current">
            {t(`experiments.vocalfolds.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const LOOP = { width: 340, height: 284, left: 42, right: 326, top: 36, base: 196, rows: [252, 272] } as const;

/** The pressure on the lower edges over their width, through one settled swing: out along one line, back along another. */
export function LoopChart({ throat, swing }: { throat: Throat; swing: Beat | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const right = roundTop(swing ? Math.max(...swing.lower_mm) : 0);
  const x = (mm: number) => LOOP.left + (Math.max(0, mm) / right) * (LOOP.right - LOOP.left);
  const y = (cm: number) => LOOP.base - (cm / throat.pressure_cm) * (LOOP.base - LOOP.top);
  const points = swing ? swing.lower_mm.map((mm, n) => `${x(mm).toFixed(1)},${y(swing.push_cm[n]).toFixed(1)}`) : [];
  const widest = swing ? swing.lower_mm.indexOf(Math.max(...swing.lower_mm)) : 0;
  const tightest = swing ? swing.lower_mm.indexOf(Math.min(...swing.lower_mm)) : 0;
  // The swing begins on the way out: out from the tightest place, past the list's end, to the widest.
  const ways = [
    { key: "out", color: hue(LOWER_HUE), line: [...points.slice(tightest), ...points.slice(1, widest + 1)] },
    { key: "back", color: hue(UPPER_HUE), line: points.slice(widest, tightest + 1) },
  ];
  return (
    <svg
      viewBox={`0 0 ${LOOP.width} ${LOOP.height}`}
      role="img"
      aria-label={t("experiments.vocalfolds.view_loop")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={12} className="fill-current">
        {t("experiments.vocalfolds.chart.push")}
      </text>
      <path d={`M${LOOP.left},${LOOP.top} V${LOOP.base} H${LOOP.right}`} fill="none" stroke="currentColor" />
      {[0, throat.pressure_cm / 2, throat.pressure_cm].map((cm) => (
        <text key={cm} x={LOOP.left - 6} y={y(cm) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(cm, cm === 0 ? 0 : 1, locale)}
        </text>
      ))}
      {[0, right / 2, right].map((mm) => (
        <text key={mm} x={x(mm)} y={LOOP.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(mm, mm === 0 ? 0 : 2, locale)}
        </text>
      ))}
      <text x={LOOP.right} y={LOOP.base + 34} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.vocalfolds.chart.width")}
      </text>
      {swing && <polygon points={points.join(" ")} fill="currentColor" fillOpacity={0.12} />}
      {ways.map(({ key, color, line }, k) => (
        <g key={key}>
          <polyline data-testid={`loop-${key}`} points={line.join(" ")} fill="none" stroke={color} strokeWidth={3} />
          <line x1={14} x2={34} y1={LOOP.rows[k] - 4} y2={LOOP.rows[k] - 4} stroke={color} strokeWidth={4} />
          <text x={42} y={LOOP.rows[k]} fontSize={12} className="fill-current">
            {t(`experiments.vocalfolds.chart.${key}`)}
          </text>
        </g>
      ))}
      {!swing && (
        <text x={(LOOP.left + LOOP.right) / 2} y={116} fontSize={13} textAnchor="middle" className="fill-current">
          {t("experiments.vocalfolds.chart.none")}
        </text>
      )}
    </svg>
  );
}
