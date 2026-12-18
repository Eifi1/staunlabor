/**
 * The drawings of the vortex street's page: `TankView`, the tank from above
 * with the rod, the stream and the eddies or the street behind it; and
 * `StrouhalChart`, Strouhal's number against the Reynolds number, Roshko's
 * lines and the formula most often quoted.
 *
 * Apart from `vortex-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `vortex-sections.tsx` the text below it, and this file the drawings.
 *
 * Every number drawn is the port's (`simulate/vortex.ts`): the eddies' length,
 * the vortices' places and turns, the rows' spacing and width. What the drawing
 * adds is its own: the eddies' and the vortices' shapes (an ellipse, a spiral),
 * a new vortex growing over its first half period, the street fading far out,
 * and the stream's arrows.
 */

import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FORMATION_D,
  IRREGULAR_RE,
  MOST_RE,
  ONSET_RE,
  STABLE_TOP_RE,
  quotedStrouhal,
  strouhal,
  vortices,
  type Rod,
  type VortexFigures,
} from "./simulate/vortex";
import { STAGE, VIEW_FRAME } from "./stage";

/** The tank from above: 540 by 190 px, the rod's middle at (80, 95), 36 px a rod diameter. */
const TANK = { width: 540, height: 190, cx: 80, cy: 95, d: 36 } as const;
/** How far behind the rod's middle the street is drawn, rod diameters: to the frame's edge. */
export const STREET_D = (TANK.width - TANK.cx) / TANK.d;
/** The two rows' colours, the side above and the side below, as the dye of a tank's two sides. */
export const ABOVE_HUE = 0;
export const BELOW_HUE = 4;
const ROD_HUE = 1;
/** A vortex drawn: its spiral's radius over half the rows' distance, at most this many rod diameters. */
const SPIRAL_SHARE = 0.9;
const SPIRAL_MOST_D = 0.9;
const SPIRAL_TURNS = 1.75;
/** How faint the street gets at the frame's edge. */
const FADE = 0.6;

const sx = (xD: number) => TANK.cx + xD * TANK.d;
const sy = (yD: number) => TANK.cy - yD * TANK.d;

/** A spiral round `(cx, cy)` out to `r` px, turning clockwise on the screen
 *  for `clockwise`, with a head at its outer end the way it turns. */
function spiral(cx: number, cy: number, r: number, clockwise: boolean): { path: string; head: string } {
  const steps = 40;
  const turn = clockwise ? 1 : -1;
  const most = 2 * Math.PI * SPIRAL_TURNS;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (most * i) / steps;
    const rr = (r * i) / steps;
    return [cx + rr * Math.cos(turn * angle), cy + rr * Math.sin(turn * angle)] as const;
  });
  const path = points.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [x, y] = points[steps];
  // The tangent at the end, along the turn: the head points that way.
  const tx = -Math.sin(turn * most) * turn;
  const ty = Math.cos(turn * most) * turn;
  const size = Math.max(2.5, r * 0.35);
  const head = `M ${(x + tx * size).toFixed(1)} ${(y + ty * size).toFixed(1)} L ${(x - ty * size * 0.6).toFixed(1)} ${(y + tx * size * 0.6).toFixed(1)} L ${(x + ty * size * 0.6).toFixed(1)} ${(y - tx * size * 0.6).toFixed(1)} Z`;
  return { path, head };
}

/** The street at `phase`: each vortex a spiral in its side's colour, turning
 *  its way, grown over its first half period, fainter far out. */
function Street({ re, phase, spacingD, widthD }: { re: number; phase: number; spacingD: number; widthD: number }) {
  const hue = useChartHue();
  const full = Math.min(SPIRAL_MOST_D, (SPIRAL_SHARE * widthD) / 2) * TANK.d;
  return (
    <g aria-hidden fill="none" strokeWidth={2} strokeLinecap="round">
      {vortices(re, phase, STREET_D).map(([x, y, spin], k) => {
        const grown = Math.min(1, 0.2 + (x - FORMATION_D) / (spacingD / 2));
        const fade = 1 - (FADE * (x - FORMATION_D)) / (STREET_D - FORMATION_D);
        const color = hue(y > 0 ? ABOVE_HUE : BELOW_HUE);
        // The row above turns clockwise (spin −1), as it stands on the screen.
        const { path, head } = spiral(sx(x), sy(y), full * grown, spin < 0);
        return (
          <g key={k} stroke={color} opacity={fade}>
            <path d={path} />
            <path d={head} fill={color} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

/** The two eddies standing behind the rod, `lengthD` rod diameters long from
 *  its back, and the line that closes them off from the stream. */
function Eddies({ lengthD }: { lengthD: number }) {
  const hue = useChartHue();
  if (lengthD <= 0) return null;
  const end = 0.5 + lengthD;
  const rx = Math.max(0.03, 0.4 * lengthD);
  const ry = Math.min(0.22, 0.6 * rx + 0.05);
  const cx = 0.5 + lengthD / 2;
  return (
    <g aria-hidden fill="none" strokeWidth={1.8}>
      <path
        d={`M ${sx(0)} ${sy(0.5)} C ${sx(0.5 + 0.6 * lengthD)} ${sy(0.55)} ${sx(end)} ${sy(0.3)} ${sx(end)} ${sy(0)} C ${sx(end)} ${sy(-0.3)} ${sx(0.5 + 0.6 * lengthD)} ${sy(-0.55)} ${sx(0)} ${sy(-0.5)}`}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {[1, -1].map((side) => {
        const color = hue(side > 0 ? ABOVE_HUE : BELOW_HUE);
        const top = sy(side * 0.27) - side * ry * TANK.d;
        return (
          <g key={side} stroke={color}>
            <ellipse cx={sx(cx)} cy={sy(side * 0.27)} rx={rx * TANK.d} ry={ry * TANK.d} />
            {/* On the eddy's side away from the axis the water runs downstream. */}
            <path
              d={`M ${sx(cx) + 4} ${top} L ${sx(cx) - 2} ${top - 3.5} L ${sx(cx) - 2} ${top + 3.5} Z`}
              fill={color}
              stroke="none"
            />
          </g>
        );
      })}
    </g>
  );
}

/** The stream's arrows on the left, and its speed and the rod's size written beside them. */
function Stream({ rod }: { rod: Rod }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g aria-hidden>
      <g stroke="currentColor" strokeWidth={1.6} fill="currentColor" opacity={0.7}>
        {[-1.8, 0, 1.8].map((y) => (
          <g key={y}>
            <line x1={sx(-2.1)} y1={sy(y)} x2={sx(-1.1)} y2={sy(y)} />
            <path
              d={`M ${sx(-0.85)} ${sy(y)} L ${sx(-1.1)} ${sy(y) - 4.5} L ${sx(-1.1)} ${sy(y) + 4.5} Z`}
              stroke="none"
            />
          </g>
        ))}
      </g>
      <text x={sx(-2.1)} y={sy(1.8) - 8} fontSize={14} className="fill-current">
        {t("experiments.vortex.view.speed", { u: formatNumber(rod.speed_m_s * 100, 2, locale) })}
      </text>
      <text x={sx(-2.1)} y={sy(-1.8) + 20} fontSize={14} className="fill-current">
        {t("experiments.vortex.view.rod", { d: formatNumber(rod.diameter_m * 100, 2, locale) })}
      </text>
    </g>
  );
}

/** The tank from above: the stream from the left, the rod, and behind it the
 *  stream closed, the two eddies or the street at `phase`. */
export function TankView({
  rod,
  shown,
  phase,
  label,
}: {
  rod: Rod;
  shown: VortexFigures;
  phase: number;
  label: string;
}) {
  const hue = useChartHue();
  const street = shown.street;
  return (
    <svg
      viewBox={`0 0 ${TANK.width} ${TANK.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Stream rod={rod} />
      {shown.eddy_length_d !== null && <Eddies lengthD={shown.eddy_length_d} />}
      {street && (
        <Street
          re={shown.reynolds}
          phase={phase}
          spacingD={street.wavelength_m / rod.diameter_m}
          widthD={street.width_m / rod.diameter_m}
        />
      )}
      <circle cx={sx(0)} cy={sy(0)} r={TANK.d / 2} fill={hue(ROD_HUE)} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

const CHART_ROWS = 160;
/** The chart's Reynolds numbers: from a little below the onset to Roshko's last. */
const CHART_FROM_RE = 30;
const ROSHKO_HUE = 4;
const QUOTED_HUE = 2;

function strouhalRows() {
  const lo = Math.log10(CHART_FROM_RE);
  const hi = Math.log10(MOST_RE);
  const xs = Array.from({ length: CHART_ROWS + 1 }, (_, k) => lo + ((hi - lo) * k) / CHART_ROWS);
  xs.push(Math.log10(ONSET_RE), Math.log10(STABLE_TOP_RE), Math.log10(IRREGULAR_RE));
  return xs
    .sort((a, b) => a - b)
    .map((x) => {
      const re = Math.min(MOST_RE, 10 ** x);
      return { x, roshko: strouhal(re), quoted: quotedStrouhal(re) };
    });
}

/** The chart's rows are the same for every rod: worked out once. */
const STROUHAL_ROWS = strouhalRows();

/** Strouhal's number against the Reynolds number on a logarithmic axis:
 *  Roshko's lines (the page's), joined between 150 and 300, and the formula
 *  most often quoted; with `mark`, the reader's rod. */
export function StrouhalChart({ mark }: { mark?: { re: number; st: number } }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.vortex.chart.${key}`);
  const series = [
    { key: "roshko", label: c("roshko"), color: hue(ROSHKO_HUE), curve: "linear" as const },
    { key: "quoted", label: c("quoted"), color: hue(QUOTED_HUE), dashed: true, curve: "linear" as const },
  ];
  return (
    <>
      <SeriesChart
        rows={STROUHAL_ROWS}
        series={series}
        axes={[{ id: "y", title: c("strouhal"), domain: [0.1, 0.24], format: (v) => formatNumber(v, 2, locale) }]}
        x={logX({ key: "x", title: c("reynolds"), locale })}
        valueFormat={(v) => formatNumber(v, 3, locale)}
        references={[
          { axis: "x", value: Math.log10(ONSET_RE), label: "47" },
          { axis: "x", value: Math.log10(STABLE_TOP_RE), label: "150" },
          { axis: "x", value: Math.log10(IRREGULAR_RE), label: "300" },
        ]}
        markers={mark ? [{ x: Math.log10(mark.re), y: mark.st, label: c("here") }] : []}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
