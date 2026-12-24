/**
 * The drawings of the weighing wire's page: `BarView`, `BridgeView`, `TrickView`.
 *
 * Apart from `straingauge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `straingauge-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/straingauge.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Scale, ScaleFigures } from "./simulate/straingauge";
import { STAGE, VIEW_FRAME } from "./stage";

const STRETCH_HUE = 4;
const SQUEEZE_HUE = 0;

/** The bar in its own units: its clamped end, its tip, its middle line; units a millimetre of thickness; and how far
 *  the tip goes down for a thousandth of strain on the page's 9 mm. */
const BAR = { width: 360, height: 200, root: 56, tip: 300, axis: 112, perMm: 2.4, sag: 34 } as const;
/** The two places along the bar where gauges are drawn. */
const PLACES = [
  [70, 100],
  [110, 140],
] as const;

/** The middle line's sag at `x` for a tip `down` by so much: a clamped bar with its load at the end. */
function sagAt(x: number, down: number): number {
  const u = Math.min(1, Math.max(0, (x - BAR.root) / (BAR.tip - BAR.root)));
  return BAR.axis + (down * (3 * u ** 2 - u ** 3)) / 2;
}

/** A gauge from the side: its track, to and fro, along the bar's face, with the name of its resistance. */
function Gauge({ place, side, half, down }: { place: 0 | 1; side: 1 | -1; half: number; down: number }) {
  const hue = useChartHue();
  const [from, to] = PLACES[place];
  const points = Array.from({ length: 13 }, (_, i) => {
    const x = from + ((to - from) * i) / 12;
    return `${x.toFixed(1)},${(sagAt(x, down) - side * (half + (i % 2 ? 6 : 1.5))).toFixed(1)}`;
  });
  const middle = (from + to) / 2;
  const name = side === 1 ? (place === 0 ? "R₁" : "R₃") : place === 0 ? "R₂" : "R₄";
  return (
    <g data-testid="gauge">
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={hue(side === 1 ? STRETCH_HUE : SQUEEZE_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <text
        x={middle}
        y={sagAt(middle, down) - side * (half + 11) + (side === 1 ? 0 : 9)}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {name}
      </text>
    </g>
  );
}

/** One of the scale's four bars from the side, bent by a quarter of the load, its gauges, and the display. */
export function BarView({ scale, shown }: { scale: Scale; shown: ScaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.straingauge.scene.${key}`, values);
  const half = (BAR.perMm * scale.thick_mm) / 2;
  const down = (BAR.sag * 1000 * shown.strain * 9) / scale.thick_mm;
  const steps = Array.from({ length: 25 }, (_, i) => BAR.root + ((BAR.tip - BAR.root) * i) / 24);
  const face = (side: 1 | -1) => steps.map((x) => `${x.toFixed(1)},${(sagAt(x, down) - side * half).toFixed(1)}`);
  const top = sagAt(BAR.tip, down) - half;
  const pressed = BAR.tip - 8;
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={t("experiments.straingauge.view_bar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={8} y={8} width={128} height={34} rx={5} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={128} y={33} fontSize={21} fontWeight={700} textAnchor="end" className="fill-current" data-testid="shown">
        {`${formatNumber(shown.shown_kg, 1, locale)} kg`}
      </text>
      <rect x={24} y={72} width={BAR.root - 24} height={80} className="fill-current" fillOpacity={0.35} />
      <path
        d={`M${face(1).join(" L")} L${face(-1).reverse().join(" L")} Z`}
        className="fill-current"
        fillOpacity={0.15}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {scale.gauges === 4 && <Gauge place={0} side={1} half={half} down={down} />}
      {scale.gauges === 4 && <Gauge place={0} side={-1} half={half} down={down} />}
      <Gauge place={1} side={1} half={half} down={down} />
      {scale.gauges >= 2 && <Gauge place={1} side={-1} half={half} down={down} />}
      {scale.mass_kg > 0 && (
        <g>
          <line x1={pressed} y1={20} x2={pressed} y2={top - 9} stroke="currentColor" strokeWidth={3} />
          <path d={`M${pressed - 6},${top - 10} h12 l-6,9 Z`} className="fill-current" />
          <text x={pressed - 8} y={30} fontSize={13} textAnchor="end" className="fill-current">
            {s("load", { mass: formatNumber(scale.mass_kg, 1, locale) })}
          </text>
        </g>
      )}
      {(["stretched", "squeezed"] as const).map((key, i) => (
        <g key={key}>
          <circle cx={14 + 84 * i} cy={188} r={4.5} fill={hue(i === 0 ? STRETCH_HUE : SQUEEZE_HUE)} />
          <text x={22 + 84 * i} y={192} fontSize={11.5} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
      <text x={352} y={192} fontSize={11.5} textAnchor="end" className="fill-current">
        {s("strain", { strain: formatNumber(1e6 * shown.strain, 0, locale) })}
      </text>
    </svg>
  );
}

/** The bridge in its own units: its four corners, and a resistance's length and thickness. */
const DIAMOND = { width: 360, height: 220, x: 180, top: 24, bottom: 200, left: 88, right: 272, y: 112 } as const;
/** The voltmeter's reach either way, mV: the thinnest bar under the most weight. */
const METER_MV = 13;

/** One resistance on its edge of the diamond, with its name and value outside it. */
function Resistance({ index, ohm, gauge }: { index: 0 | 1 | 2 | 3; ohm: number; gauge: boolean }) {
  const locale = useLocale();
  const hue = useChartHue();
  const left = index < 2;
  const upper = index === 0 || index === 3;
  const x = left ? (DIAMOND.left + DIAMOND.x) / 2 : (DIAMOND.right + DIAMOND.x) / 2;
  const y = upper ? (DIAMOND.top + DIAMOND.y) / 2 : (DIAMOND.bottom + DIAMOND.y) / 2;
  const slope = (Math.atan2(DIAMOND.y - DIAMOND.top, DIAMOND.x - DIAMOND.left) * 180) / Math.PI;
  const stretched = index % 2 === 0;
  return (
    <g>
      <g transform={`translate(${x},${y}) rotate(${left === upper ? -slope : slope})`}>
        <rect x={-20} y={-7} width={40} height={14} rx={2} fill="var(--bg-surface-2)" />
        <rect
          x={-20}
          y={-7}
          width={40}
          height={14}
          rx={2}
          fill={gauge ? hue(stretched ? STRETCH_HUE : SQUEEZE_HUE) : "none"}
          fillOpacity={0.75}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      </g>
      <text
        x={left ? x - 24 : x + 24}
        y={upper ? y - 8 : y + 16}
        fontSize={12}
        textAnchor={left ? "end" : "start"}
        className="fill-current"
      >
        {`${["R₁", "R₂", "R₃", "R₄"][index]} ${formatNumber(ohm, 2, locale)} Ω`}
      </text>
    </g>
  );
}

/** The four resistances across the battery, the voltage of either middle, and the voltmeter between them. */
export function BridgeView({ scale, shown }: { scale: Scale; shown: ScaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, top, bottom, left, right } = DIAMOND;
  const mv = 1000 * shown.bridge_v;
  const turn = (60 * Math.min(METER_MV, Math.max(-METER_MV, mv))) / METER_MV;
  const active = [scale.gauges === 4, scale.gauges === 4, true, scale.gauges >= 2];
  const trimmed = [(left + x) / 2, (bottom + y) / 2];
  return (
    <svg
      viewBox={`0 0 ${DIAMOND.width} ${DIAMOND.height}`}
      role="img"
      aria-label={t("experiments.straingauge.view_bridge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${x},${top} L${left},${y} L${x},${bottom} L${right},${y} Z M${x},6 V${top} M${x},${bottom} V214 M${left},${y} H${right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {shown.ohms.map((ohm, i) => (
        <Resistance key={i} index={i as 0 | 1 | 2 | 3} ohm={ohm} gauge={active[i]} />
      ))}
      <path
        d={`M${trimmed[0] - 15},${trimmed[1] + 15} l30,-30 m-9,1 l9,-1 l-1,9`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      />
      {[
        [left, y],
        [right, y],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={3} className="fill-current" />
      ))}
      <circle cx={x} cy={y} r={36} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      <line x1={x} y1={y - 31} x2={x} y2={y - 26} stroke="currentColor" strokeWidth={1.5} />
      <line
        x1={x}
        y1={y + 4}
        x2={x}
        y2={y - 24}
        stroke={hue(1)}
        strokeWidth={2.5}
        strokeLinecap="round"
        transform={`rotate(${turn.toFixed(2)} ${x} ${y + 4})`}
        data-testid="needle"
      />
      <text x={x} y={y + 20} fontSize={11.5} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${formatNumber(mv, 2, locale)} mV`}
      </text>
      <text x={left - 8} y={y + 4} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(shown.left_v, 4, locale)} V`}
      </text>
      <text x={right + 8} y={y + 4} fontSize={12} className="fill-current">
        {`${formatNumber(shown.right_v, 4, locale)} V`}
      </text>
      <text x={x + 7} y={15} fontSize={12} className="fill-current">
        +5 V
      </text>
      <text x={x + 7} y={214} fontSize={12} className="fill-current">
        0 V
      </text>
    </svg>
  );
}

/** The two scales of the trick: where both run, their heights, and the volts of the lower one, 500 times finer. */
const ZOOM = { width: 360, height: 170, from: 30, to: 330, upper: 38, lower: 134, low: 2.495, high: 2.505 } as const;

/** Both middles on the battery's five volts, and the part around the half of it, 500 times larger. */
export function TrickView({ shown }: { shown: ScaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { from, to, upper, lower, low, high } = ZOOM;
  const whole = (v: number) => from + ((to - from) * v) / 5;
  const near = (v: number) => from + ((to - from) * (v - low)) / (high - low);
  const middles = [
    { key: "left", v: shown.left_v, side: -1, hue: 2 },
    { key: "right", v: shown.right_v, side: 1, hue: 1 },
  ];
  return (
    <svg
      viewBox={`0 0 ${ZOOM.width} ${ZOOM.height}`}
      role="img"
      aria-label={t("experiments.straingauge.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${whole(low)},${upper} L${from},${lower} H${to} L${whole(high)},${upper} Z`}
        className="fill-current"
        fillOpacity={0.08}
      />
      <path
        d={`M${from},${upper} H${to} M${from},${lower} H${to} M${from},${upper - 4} v8 M${to},${upper - 4} v8`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[0, 2.5, 5].map((v) => (
        <text key={v} x={whole(v)} y={upper - 12} fontSize={12} textAnchor="middle" className="fill-current">
          {`${formatNumber(v, v === 2.5 ? 1 : 0, locale)} V`}
        </text>
      ))}
      {[2.495, 2.5, 2.505].map((v) => (
        <g key={v}>
          <line x1={near(v)} y1={lower - 4} x2={near(v)} y2={lower + 4} stroke="currentColor" strokeWidth={1.5} />
          <text x={near(v)} y={lower + 20} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(v, 3, locale)} V`}
          </text>
        </g>
      ))}
      {middles.map(({ key, v, side, hue: colour }) => (
        <g key={key}>
          <line x1={whole(v)} y1={upper - 6} x2={whole(v)} y2={upper + 6} stroke={hue(colour)} strokeWidth={2.5} />
          <line x1={near(v)} y1={lower - 30} x2={near(v)} y2={lower} stroke={hue(colour)} strokeWidth={2.5} />
          <text
            x={near(v) + 6 * side}
            y={lower - 14}
            fontSize={11}
            textAnchor={side === 1 ? "start" : "end"}
            className="fill-current"
          >
            {`${t(`experiments.straingauge.trick.${key}`)} ${formatNumber(v, 4, locale)} V`}
          </text>
        </g>
      ))}
      <line
        x1={near(shown.left_v)}
        y1={lower - 26}
        x2={near(shown.right_v)}
        y2={lower - 26}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text
        x={(near(shown.left_v) + near(shown.right_v)) / 2}
        y={lower - 32}
        fontSize={13}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
      >
        {`${formatNumber(1000 * shown.bridge_v, 2, locale)} mV`}
      </text>
    </svg>
  );
}
