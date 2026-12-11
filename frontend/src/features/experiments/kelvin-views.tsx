/**
 * The drawings of the kelvin exhibit's page: `KelvinView`, `TraceView`.
 *
 * Apart from `kelvin-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `kelvin-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { START_V, breakdownV, figures, type Cans, type Dropper } from "./simulate/kelvin";
import { VIEW_FRAME } from "./stage";

/** The trace under the drawing: the last this many seconds of the run. */
export const TRACE_S = 20;

export const POSITIVE_HUE = 0;
export const NEGATIVE_HUE = 1;
export const VOLTAGE_HUE = 2;

/** A drop tearing off inside its ring, on its way into the can. */
export interface Drop {
  born: number;
  q: number;
}

/** How strongly something at `volts` is drawn, 0 to 1: by its logarithm from
 *  the start's stray volt to a can's voltage at the spark, so the steady
 *  growth by `e` a second shows as a steady brightening. */
function level(volts: number, dropper: Dropper): number {
  const top = Math.log(breakdownV(dropper) / 2 / START_V);
  return Math.max(0, Math.min(1, Math.log(Math.max(Math.abs(volts), START_V) / START_V) / top));
}

/** The reservoir, the two jets, the rings, the cans wired crosswise and the
 *  spark gap between them; the drops coloured by the sign of their charge. */
export function KelvinView({
  dropper,
  cans,
  clock,
  left,
  right,
  glow,
}: {
  dropper: Dropper;
  cans: Cans;
  clock: number;
  left: readonly Drop[];
  right: readonly Drop[];
  glow: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const fall = figures(dropper).fall_s;
  const signed = (volts: number) => hue(volts >= 0 ? POSITIVE_HUE : NEGATIVE_HUE);
  // The gap in the drawing: wider as it is set, not to scale.
  const gap = 1 + 1.8 * dropper.gap_m * 1000;
  const ballL = 150 - gap / 2 - 4;
  const ballR = 150 + gap / 2 + 4;
  const zigzag = Array.from({ length: 6 }, (_, k) => {
    const x = 150 - gap / 2 + (gap * k) / 5;
    return `${x},${k === 0 || k === 5 ? 178 : k % 2 ? 174 : 182}`;
  }).join(" ");
  const drops = (list: readonly Drop[], x: number) =>
    list.map((d) => {
      const share = Math.min(1, (clock - d.born) / fall);
      return (
        <circle
          key={`${x}-${d.born}`}
          cx={x}
          cy={72 + 78 * share * share}
          r={2.4}
          fill={signed(d.q)}
          fillOpacity={0.3 + 0.7 * level(d.q / dropper.coupling_f, dropper)}
        />
      );
    });
  const can = (x: number, volts: number) => (
    <g>
      <rect
        x={x}
        y={150}
        width={60}
        height={56}
        rx={3}
        fill={signed(volts)}
        fillOpacity={0.4 * level(volts, dropper)}
      />
      <text
        x={x + 30}
        y={186}
        textAnchor="middle"
        fontSize={8 + 14 * level(volts, dropper)}
        fill={signed(volts)}
        fillOpacity={0.3 + 0.7 * level(volts, dropper)}
      >
        {volts >= 0 ? "+" : "−"}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 300 222" role="img" aria-label={t("experiments.kelvin.view")} className={VIEW_FRAME}>
      {/* The reservoir and its two pipes, the water at no voltage. */}
      <rect x={110} y={4} width={80} height={14} rx={2} className="fill-current" fillOpacity={0.15} />
      <g fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
        <rect x={110} y={4} width={80} height={14} rx={2} />
        <polyline points="130,18 130,26 100,26 100,44" />
        <polyline points="170,18 170,26 200,26 200,44" />
        {/* The jets, whole down into the rings. */}
        <line x1={100} y1={44} x2={100} y2={68} strokeOpacity={0.6} strokeWidth={2} />
        <line x1={200} y1={44} x2={200} y2={68} strokeOpacity={0.6} strokeWidth={2} />
        {/* The cans, open at the top, on their insulating feet; the floor. */}
        <path d="M 70 150 V 206 H 130 V 150" />
        <path d="M 170 150 V 206 H 230 V 150" />
        <line x1={20} y1={216} x2={280} y2={216} />
        {/* The balls of the spark gap on their arms. */}
        <line x1={130} y1={178} x2={ballL} y2={178} />
        <line x1={170} y1={178} x2={ballR} y2={178} />
      </g>
      <rect x={85} y={206} width={30} height={10} className="fill-current" fillOpacity={0.3} />
      <rect x={185} y={206} width={30} height={10} className="fill-current" fillOpacity={0.3} />
      {can(70, cans.left_v)}
      {can(170, cans.right_v)}
      {/* The wires crosswise: the left ring to the right can, the right ring to the left can. */}
      <g stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke">
        <line x1={116} y1={68} x2={170} y2={150} />
        <line x1={184} y1={68} x2={130} y2={150} />
      </g>
      {/* The rings, each at the voltage of the can it is wired to. */}
      <ellipse
        cx={100}
        cy={68}
        rx={16}
        ry={5}
        fill="none"
        stroke={signed(cans.right_v)}
        strokeWidth={3}
        strokeOpacity={0.3 + 0.7 * level(cans.right_v, dropper)}
        vectorEffect="non-scaling-stroke"
      />
      <ellipse
        cx={200}
        cy={68}
        rx={16}
        ry={5}
        fill="none"
        stroke={signed(cans.left_v)}
        strokeWidth={3}
        strokeOpacity={0.3 + 0.7 * level(cans.left_v, dropper)}
        vectorEffect="non-scaling-stroke"
      />
      {drops(left, 100)}
      {drops(right, 200)}
      <circle cx={ballL} cy={178} r={4} className="fill-current" />
      <circle cx={ballR} cy={178} r={4} className="fill-current" />
      {glow && (
        <g className="text-warning" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
          <polyline points={zigzag} strokeWidth={6} strokeOpacity={0.35} />
          <polyline points={zigzag} strokeWidth={2} />
        </g>
      )}
      {/* The cans' voltages named beside them, clear of the falling drops. */}
      <g fontSize={9} fill="currentColor" fontStyle="italic" textAnchor="middle">
        <text x={56} y={182}>
          V
          <tspan fontSize={6} dy={2}>
            L
          </tspan>
        </text>
        <text x={244} y={182}>
          V
          <tspan fontSize={6} dy={2}>
            R
          </tspan>
        </text>
      </g>
    </svg>
  );
}

/** The voltage between the cans over the last seconds: slow rises that shoot
 *  up, each cut off by a spark at the breakdown voltage. */
export function TraceView({ trace, clock, top }: { trace: readonly [number, number][]; clock: number; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = clock - TRACE_S;
  const y = (volts: number) => 58 - (50 * Math.min(Math.abs(volts), top * 1.05)) / top;
  const points = trace
    .filter(([s]) => s >= from)
    .map(([s, u]) => `${((s - from) / TRACE_S) * 300},${y(u)}`)
    .join(" ");
  const kv = formatNumber(top / 1000, 1, locale);
  return (
    <svg
      viewBox="0 0 300 64"
      role="img"
      aria-label={t("experiments.kelvin.play.trace", { seconds: TRACE_S, kv })}
      className={VIEW_FRAME}
    >
      <line x1={0} y1={58} x2={300} y2={58} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      <line
        x1={0}
        y1={8}
        x2={300}
        y2={8}
        stroke="currentColor"
        strokeDasharray="4 3"
        vectorEffect="non-scaling-stroke"
      />
      <text x={4} y={18} fontSize={8} fill="currentColor">
        {kv} kV
      </text>
      <polyline
        points={points}
        fill="none"
        stroke={hue(VOLTAGE_HUE)}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
