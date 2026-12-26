/**
 * The drawings of the page on the ring with two gaps: `RingScene` (the ring, what flows through each side, the voltmeter),
 * `WavesView` (the two gaps' currents as arrows that add up, against the current sent) and `VoltageChart` (the voltage over the field,
 * where the reader stands on it, and in the trick a second dot a millionth of the Earth's field on).
 *
 * Apart from `squid-page.tsx` (the size limits): the page holds the state and the play, `squid-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/squid.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FIELD_NT, figures, floorTenth, GAP_UA, voltageUv, type Ring, type RingFigures } from "./simulate/squid";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The hues: the current through the left gap, through the right one, the voltage. */
const HUE = { left: 0, right: 1, volts: 4 } as const;

/** An arrow from one point to another, its head at the end; nothing where it would be shorter than its head. */
function Arrow({ from, to, colour, width }: { from: Point; to: Point; colour: string; width: number }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  const head = 5 + 1.6 * width;
  if (long < 2) return null;
  const [ux, uy] = [dx / long, dy / long];
  const tip = Math.min(head, long);
  const neck: Point = [to[0] - ux * tip, to[1] - uy * tip];
  const half = tip * 0.5;
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={neck[0]} y2={neck[1]} stroke={colour} strokeWidth={width} />
      <polygon
        points={path([to, [neck[0] - uy * half, neck[1] + ux * half], [neck[0] + uy * half, neck[1] - ux * half]])}
        fill={colour}
      />
    </g>
  );
}

const SCENE = { width: 360, height: 226, cx: 116, cy: 113, r: 58, wire: 34, foot: 192, meter: 306 } as const;
/** Where the field's dots stand around the ring's middle, in degrees. */
const FIELD_DOTS = [30, 70, 110, 150, 210, 250, 290, 330] as const;

/** One side of the ring: its arm with the gap in the middle, and an arrow as thick as the current that flows there. */
function Side({ left, current, colour, lit }: { left: boolean; current: number; colour: string; lit: boolean }) {
  const locale = useLocale();
  const { cx, cy, r } = SCENE;
  const side = left ? -1 : 1;
  const at = (degrees: number): Point => [
    cx + side * r * Math.cos((degrees * Math.PI) / 180),
    cy + r * Math.sin((degrees * Math.PI) / 180),
  ];
  const arc = (from: number, to: number) => {
    const [[x1, y1], [x2, y2]] = [at(from), at(to)];
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 ${left ? 0 : 1} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const width = 1.5 + Math.abs(current) / 5;
  const ends = [at(24), at(52)] as const;
  const [from, to] = current < 0 ? [ends[1], ends[0]] : ends;
  return (
    <g>
      <path d={arc(-90, -7)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={13} />
      <path d={arc(7, 90)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={13} />
      <rect
        x={cx + side * r - 7.5}
        y={cy - 5.5}
        width={15}
        height={11}
        fill={lit ? colour : "var(--bg-surface)"}
        stroke="currentColor"
        strokeWidth={1}
      />
      <Arrow from={from} to={to} colour={colour} width={width} />
      <text
        x={cx + side * (r + 13)}
        y={cy + 4}
        fontSize={11}
        textAnchor={left ? "end" : "start"}
        className="fill-current"
      >
        {formatNumber(current, 1, locale)}
        {"\u00a0µA"}
      </text>
    </g>
  );
}

/** The voltmeter beside the ring, its needle and its number. */
function Meter({ volts, colour }: { volts: number; colour: string }) {
  const locale = useLocale();
  const { meter, cy } = SCENE;
  // Full scale is what 40 µA give at half a quantum: 60 µV.
  const angle = ((-60 + 120 * Math.min(1, volts / 60)) * Math.PI) / 180;
  return (
    <g>
      <rect x={meter - 44} y={cy - 40} width={88} height={80} rx={6} fill="var(--bg-surface)" stroke="currentColor" />
      <path
        d={`M ${meter - 26} ${cy - 5} A 30 30 0 0 1 ${meter + 26} ${cy - 5}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <line
        x1={meter}
        y1={cy + 10}
        x2={meter + 36 * Math.sin(angle)}
        y2={cy + 10 - 36 * Math.cos(angle)}
        stroke={colour}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <text x={meter} y={cy + 30} fontSize={12.5} textAnchor="middle" className="fill-current">
        {formatNumber(volts, 2, locale)}
        {"\u00a0µV"}
      </text>
    </g>
  );
}

/** The ring from above, the field through it, what flows on each side, and the voltage between top and bottom. */
export function RingScene({ ring, shown }: { ring: Ring; shown: RingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, cx, cy, r, wire, foot, meter } = SCENE;
  const lit = shown.voltage_uv > 0;
  const strong = ring.field_nt / FIELD_NT[1];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.squid.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.4}>
        <polyline
          points={path([
            [cx, wire],
            [meter, wire],
            [meter, cy - 40],
          ])}
        />
        <polyline
          points={path([
            [cx, foot],
            [meter, foot],
            [meter, cy + 40],
          ])}
        />
      </g>
      <Side left current={shown.left_ua} colour={hue(HUE.left)} lit={lit} />
      <Side left={false} current={shown.right_ua} colour={hue(HUE.right)} lit={lit} />
      <Arrow from={[cx, 6]} to={[cx, cy - r - 4]} colour="currentColor" width={2.4} />
      <Arrow from={[cx, cy + r + 4]} to={[cx, height - 6]} colour="currentColor" width={2.4} />
      <text x={cx - 10} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {formatNumber(ring.bias_ua, 1, locale)}
        {"\u00a0µA"}
      </text>
      {FIELD_DOTS.map((degrees) => (
        <circle
          key={degrees}
          cx={cx + 38 * Math.cos((degrees * Math.PI) / 180)}
          cy={cy + 38 * Math.sin((degrees * Math.PI) / 180)}
          r={ring.field_nt > 0 ? 1.4 + 2.6 * strong : 0}
          fill="currentColor"
          fillOpacity={0.7}
        />
      ))}
      <text x={cx} y={cy - 2} fontSize={11.5} textAnchor="middle" className="fill-current">
        {formatNumber(ring.field_nt, 2, locale)}
        {"\u00a0nT"}
      </text>
      <text x={cx} y={cy + 13} fontSize={11.5} textAnchor="middle" className="fill-current">
        {formatNumber(shown.quanta, 2, locale)}
        {"\u00a0Φ₀"}
      </text>
      <Meter volts={shown.voltage_uv} colour={hue(HUE.volts)} />
    </svg>
  );
}

const WAVES = { width: 360, height: 238, x: 180, y: 86, perUa: 7.5, left: 30, carried: 194, sent: 228 } as const;

/** Each gap's strongest current as an arrow, turned apart by the flux; what they reach together is what the ring carries. */
export function WavesView({ ring, shown }: { ring: Ring; shown: RingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, x, y, perUa, left, carried, sent } = WAVES;
  const angle = Math.PI * shown.quanta;
  const long = GAP_UA * perUa;
  const middle: Point = [x + long * Math.cos(angle), y - long * Math.sin(angle)];
  const end: Point = [x + 2 * long * Math.cos(angle), y];
  const w = (key: string, amps: number) => t(`experiments.squid.waves.${key}`, { v: formatNumber(amps, 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.squid.view_waves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={x - 2 * long} y1={y} x2={x + 2 * long} y2={y} stroke="currentColor" strokeOpacity={0.2} />
      <line x1={x} y1={y} x2={end[0]} y2={y} stroke="currentColor" strokeOpacity={0.45} strokeWidth={7} />
      <Arrow from={[x, y]} to={middle} colour={hue(HUE.left)} width={3} />
      <Arrow from={middle} to={end} colour={hue(HUE.right)} width={3} />
      <circle cx={x} cy={y} r={3} fill="currentColor" />
      <text x={left} y={carried - 12} fontSize={11.5} className="fill-current">
        {w("carried", floorTenth(shown.critical_ua))}
      </text>
      <rect
        x={left}
        y={carried - 7}
        width={shown.critical_ua * perUa}
        height={8}
        fill="currentColor"
        fillOpacity={0.45}
      />
      <text x={left} y={sent - 12} fontSize={11.5} className="fill-current">
        {w("sent", ring.bias_ua)}
      </text>
      <rect
        x={left}
        y={sent - 7}
        width={ring.bias_ua * perUa}
        height={8}
        fill={hue(HUE.volts)}
        fillOpacity={shown.voltage_uv > 0 ? 1 : 0.4}
      />
    </svg>
  );
}

const CHART = { width: 360, height: 210, left: 40, right: 348, top: 48, foot: 164 } as const;

/** The voltage over the field at this ring's area and current. `next`: a second dot at that field, and the step between. */
export function VoltageChart({
  ring,
  label,
  to = FIELD_NT[1],
  next,
}: {
  ring: Ring;
  label: string;
  /** The field at the axis' right end. */
  to?: number;
  next?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(HUE.volts);
  const { width, height, left, right, top, foot } = CHART;
  const { quantum_nt } = figures(ring);
  // The most there is, at half a quantum, where the two gaps cancel.
  const most = voltageUv(ring, quantum_nt / 2);
  const x = (field: number) => left + ((right - left) * field) / to;
  const y = (volts: number) => foot - ((foot - top) * volts) / most;
  const course = Array.from({ length: 1001 }, (_, k): Point => {
    const field = (to * k) / 1000;
    return [x(field), y(voltageUv(ring, field))];
  });
  // The span's words stand above it where it is long, else beside it.
  const wide = x(quantum_nt) - left > 150;
  const dots = next === undefined ? [ring.field_nt] : [ring.field_nt, next];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <text x={8} y={16} fontSize={11.5} className="fill-current">
        {t("experiments.squid.chart.voltage")}
      </text>
      {[0, most / 2, most].map((volts) => (
        <g key={volts}>
          <line
            x1={left}
            y1={y(volts)}
            x2={right}
            y2={y(volts)}
            stroke="currentColor"
            strokeOpacity={volts ? 0.2 : 0.6}
          />
          <text x={left - 5} y={y(volts) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(volts, volts ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <text key={k} x={x((to * k) / 5)} y={foot + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber((to * k) / 5, to < 5 ? 1 : 0, locale)}
        </text>
      ))}
      {quantum_nt <= to && (
        <g>
          <polyline
            points={path([
              [left, top - 4],
              [left, top - 10],
              [x(quantum_nt), top - 10],
              [x(quantum_nt), top - 4],
            ])}
            fill="none"
            stroke="currentColor"
          />
          <text
            x={wide ? (left + x(quantum_nt)) / 2 : x(quantum_nt) + 6}
            y={wide ? top - 15 : top - 7}
            fontSize={11.5}
            textAnchor={wide ? "middle" : "start"}
            className="fill-current"
          >
            {t("experiments.squid.chart.quantum")}
          </text>
        </g>
      )}
      <polyline points={path(course)} fill="none" stroke={colour} strokeWidth={2.4} strokeLinejoin="round" />
      {next !== undefined &&
        dots.map((field) => (
          <line
            key={field}
            x1={left}
            y1={y(voltageUv(ring, field))}
            x2={x(field)}
            y2={y(voltageUv(ring, field))}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
        ))}
      {dots.map((field) => (
        <circle
          key={field}
          cx={x(field)}
          cy={y(voltageUv(ring, field))}
          r={next === undefined ? 5 : 3.5}
          fill={colour}
          stroke="var(--bg-surface)"
          strokeWidth={1.2}
        />
      ))}
      {next !== undefined && (
        <text x={x(next) + 10} y={y(voltageUv(ring, next)) + 14} fontSize={12} className="fill-current">
          +{formatNumber(voltageUv(ring, next) - voltageUv(ring, ring.field_nt), 1, locale)}
          {"\u00a0µV"}
        </text>
      )}
      <text x={(left + right) / 2} y={foot + 35} fontSize={11.5} textAnchor="middle" className="fill-current">
        {t("experiments.squid.chart.field")}
      </text>
    </svg>
  );
}
