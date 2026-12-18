/**
 * The drawings of the air cushion's page: `LaneView`, `SideView`, `TrickView`.
 *
 * Apart from `hover-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hover-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows; every number in them is the port's (`simulate/hover.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HOLE_M,
  PITCH_M,
  PRESETS,
  START_PUSH_M_S,
  START_SUPPLY_PA,
  drags,
  figures,
  pressurePa,
  type Disc,
  type HoverFigures,
} from "./simulate/hover";
import { STAGE, VIEW_FRAME } from "./stage";

const AIR_HUE = 1;
const DISC_HUE = 4;
const BARE_HUE = 2;
const TOTAL_HUE = 0;

/** The lanes from above, in their own units: so many pixels a metre, the start
 *  at `left`, the floating disc held at `hold` metres in the window once it is
 *  past it (the lanes then run under it). */
const LANE = { width: 360, height: 124, left: 26, pxPerM: 150, hold: 1.5, airY: 40, bareY: 90, half: 13 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The two lanes seen from above: the disc on the blowing table and the same
 *  disc on the bare one, both pushed at once; metre marks under them, the
 *  window following the floating disc. */
export function LaneView({ disc, airX, bareX, lifts }: { disc: Disc; airX: number; bareX: number; lifts: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.hover.lane.${key}`);
  const from = Math.max(0, airX - LANE.hold);
  const span = (LANE.width - LANE.left - 8) / LANE.pxPerM;
  const xOf = (m: number) => LANE.left + (m - from) * LANE.pxPerM;
  const r = clamp((disc.diameter_m / 2) * LANE.pxPerM, 3, LANE.half - 3);
  const marks = Array.from({ length: Math.ceil(span / 0.5) + 2 }, (_, i) => (Math.floor(from / 0.5) + i) * 0.5).filter(
    (m) => m >= from && m <= from + span,
  );
  const puck = (x: number, y: number, h: number) => (
    <circle cx={xOf(x)} cy={y} r={r} fill={hue(h)} stroke="currentColor" strokeWidth={1} />
  );
  return (
    <svg
      viewBox={`0 0 ${LANE.width} ${LANE.height}`}
      role="img"
      aria-label={t("experiments.hover.view_lane")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern id="hover-holes" width={6} height={6} patternUnits="userSpaceOnUse">
          <circle cx={3} cy={3} r={0.8} className="fill-current" fillOpacity={0.45} />
        </pattern>
      </defs>
      {[LANE.airY, LANE.bareY].map((y, i) => (
        <g key={y}>
          <rect
            x={4}
            y={y - LANE.half}
            width={LANE.width - 8}
            height={2 * LANE.half}
            rx={4}
            className="fill-current"
            fillOpacity={0.07}
          />
          {i === 0 && (
            <rect
              x={4}
              y={y - LANE.half}
              width={LANE.width - 8}
              height={2 * LANE.half}
              rx={4}
              fill="url(#hover-holes)"
            />
          )}
          <text x={6} y={y - LANE.half - 4} fontSize={8} className="fill-current">
            {i === 0 ? (lifts ? p("air") : p("lies")) : p("bare")}
          </text>
        </g>
      ))}
      {from === 0 &&
        [LANE.airY, LANE.bareY].map((y) => (
          <line
            key={y}
            x1={xOf(0)}
            y1={y - LANE.half}
            x2={xOf(0)}
            y2={y + LANE.half}
            stroke="currentColor"
            strokeDasharray="2 2"
          />
        ))}
      {marks.map((m) => (
        <g key={m}>
          <line
            x1={xOf(m)}
            y1={LANE.bareY + LANE.half}
            x2={xOf(m)}
            y2={LANE.bareY + LANE.half + (m % 1 === 0 ? 5 : 3)}
            stroke="currentColor"
          />
          {m % 1 === 0 && (
            <text x={xOf(m)} y={LANE.height - 4} fontSize={8} textAnchor="middle" className="fill-current">
              {`${formatNumber(m, 0, locale)} m`}
            </text>
          )}
        </g>
      ))}
      {puck(airX, LANE.airY, lifts ? DISC_HUE : BARE_HUE)}
      {xOf(bareX) > -LANE.half && puck(bareX, LANE.bareY, BARE_HUE)}
      <text x={LANE.width - 6} y={LANE.airY - LANE.half - 4} fontSize={8} textAnchor="end" className="fill-current">
        {`${formatNumber(airX, airX < 10 ? 2 : 1, locale)} m`}
      </text>
      <text x={LANE.width - 6} y={LANE.bareY - LANE.half - 4} fontSize={8} textAnchor="end" className="fill-current">
        {`${formatNumber(bareX * 100, 1, locale)} cm`}
      </text>
    </svg>
  );
}

/** The cut through table and disc, in its own units: the disc 220 wide, the
 *  table's top at `table`, the chart of the pressure under the disc below. */
const SIDE = { width: 360, height: 206, cx: 180, half: 110, table: 72, plate: 8, box: 26, top: 132, base: 196 };

/** The box's pressure is drawn as a line while it is at most so many times the
 *  disc's highest pressure. */
const BOX_WITHIN = 4;

/** The gap drawn larger than it is, on a logarithmic scale so a thicker film
 *  is drawn thicker: 10 µm at 6 units, 0.22 mm at 21, 3 mm at 33. */
const gapPx = (h: number) => (h > 0 ? clamp(8 + 10 * Math.log10(h / 1e-5), 6, 34) : 0);

/** Where a line's label stands against its line: level with it, or, where the
 *  other line is within a label's height, the higher one's above it and the
 *  lower one's below, so the two never print over each other. */
function labelShift(pa: number, other: number): number {
  const close = Math.abs(pa - other) / Math.max(pa, other) < 0.25;
  if (!close) return 3;
  return pa >= other ? -2 : 9;
}

/** An arrow from (x1, y1) to (x2, y2), its head at the end. */
function Arrow({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color: string }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const head = [a + 2.6, a - 2.6].map(
    (b) => `${(x2 + 4 * Math.cos(b)).toFixed(1)},${(y2 + 4 * Math.sin(b)).toFixed(1)}`,
  );
  return (
    <g stroke={color} fill={color}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={1.4} />
      <polygon points={`${x2},${y2} ${head.join(" ")}`} strokeWidth={0} />
    </g>
  );
}

/** The table cut through under the disc, its holes and the box of air under
 *  them; the disc floating over it (the gap drawn larger), the air coming up
 *  through the holes and leaving under the rim; under it a chart of the
 *  pressure across the disc against the table's and what the disc needs. */
export function SideView({ disc, supplyPa, shown }: { disc: Disc; supplyPa: number; shown: HoverFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hover.side.${key}`, o);
  const scale = (2 * SIDE.half) / disc.diameter_m;
  const pitch = PITCH_M * scale;
  const holes = Array.from(
    { length: 2 * Math.ceil(SIDE.cx / pitch) + 2 },
    (_, i) => SIDE.cx + (i - Math.ceil(SIDE.cx / pitch) - 0.5) * pitch,
  ).filter((x) => x > 8 && x < SIDE.width - 8);
  const lift = gapPx(shown.gap_m);
  const thick = clamp(disc.thickness_m * scale, 3, 14);
  const under = SIDE.table - lift;
  const left = SIDE.cx - SIDE.half;
  const right = SIDE.cx + SIDE.half;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const paDigits = (v: number) => (v < 10 ? 2 : v < 100 ? 1 : 0);

  // The chart is the disc's own: where the box's pressure is far above it (the
  // paper's 0.78 Pa against 150 Pa) a line at the box's height would flatten the
  // disc's to its floor, so the box is named at the top instead.
  const own = Math.max(shown.cushion_pa, shown.lifts ? pressurePa(disc, supplyPa, 0) : 0);
  const boxShown = supplyPa <= BOX_WITHIN * own;
  const top = 1.15 * (boxShown ? Math.max(supplyPa, own) : own);
  const yOf = (pa: number) => SIDE.base - (pa / top) * (SIDE.base - SIDE.top);
  const curve = shown.lifts
    ? Array.from({ length: 41 }, (_, i) => {
        const share = Math.abs(i / 20 - 1);
        return `${(left + (i / 40) * 2 * SIDE.half).toFixed(1)},${yOf(pressurePa(disc, supplyPa, share)).toFixed(1)}`;
      })
    : [];
  return (
    <svg
      viewBox={`0 0 ${SIDE.width} ${SIDE.height}`}
      role="img"
      aria-label={t("experiments.hover.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={4}
        y={SIDE.table + SIDE.plate}
        width={SIDE.width - 8}
        height={SIDE.box}
        fill={hue(AIR_HUE)}
        fillOpacity={0.18}
      />
      <text x={SIDE.cx} y={SIDE.table + SIDE.plate + 17} fontSize={9} textAnchor="middle" className="fill-current">
        {p("box", { pa: n(supplyPa, paDigits(supplyPa)) })}
      </text>
      <rect
        x={4}
        y={SIDE.table}
        width={SIDE.width - 8}
        height={SIDE.plate}
        className="fill-current"
        fillOpacity={0.35}
      />
      {holes.map((x) => (
        <rect
          key={x}
          x={x - Math.max(1, (HOLE_M * scale) / 2)}
          y={SIDE.table}
          width={Math.max(2, HOLE_M * scale)}
          height={SIDE.plate}
          fill={hue(AIR_HUE)}
        />
      ))}
      {shown.lifts &&
        holes
          .filter((x) => x > left + 4 && x < right - 4)
          .map((x) => <Arrow key={x} x1={x} y1={SIDE.table + 4} x2={x} y2={under - 1} color={hue(AIR_HUE)} />)}
      {shown.lifts &&
        [
          [left - 2, left - 22],
          [right + 2, right + 22],
        ].map(([a, b]) => (
          <Arrow key={a} x1={a} y1={under + lift / 2} x2={b} y2={under + lift / 2} color={hue(AIR_HUE)} />
        ))}
      <rect
        x={left}
        y={under - thick}
        width={2 * SIDE.half}
        height={thick}
        rx={1.5}
        fill={hue(DISC_HUE)}
        stroke="currentColor"
      />
      <text x={left} y={under - thick - 6} fontSize={9} className="fill-current">
        {shown.lifts ? p("gap", { h: n(shown.gap_m * 1000, 3) }) : p("lies")}
      </text>

      <text x={left} y={SIDE.top - 6} fontSize={9} className="fill-current">
        {p("chart")}
      </text>
      <line x1={left} y1={SIDE.base} x2={right} y2={SIDE.base} stroke="currentColor" />
      {curve.length > 0 && (
        <polygon
          points={`${left},${SIDE.base} ${curve.join(" ")} ${right},${SIDE.base}`}
          fill={hue(AIR_HUE)}
          fillOpacity={0.35}
          stroke={hue(AIR_HUE)}
        />
      )}
      {!boxShown && (
        <text x={right} y={SIDE.top + 4} fontSize={8} textAnchor="end" className="fill-current">
          {p("table_above", { pa: n(supplyPa, paDigits(supplyPa)) })}
        </text>
      )}
      {[
        { pa: supplyPa, key: "table", dash: "5 3" },
        { pa: shown.cushion_pa, key: "need", dash: "1.5 2.5" },
      ]
        .filter(({ key }) => boxShown || key === "need")
        .map(({ pa, key, dash }) => (
          <g key={key}>
            <line x1={left} y1={yOf(pa)} x2={right} y2={yOf(pa)} stroke="currentColor" strokeDasharray={dash} />
            <text
              x={right + 4}
              y={yOf(pa) + labelShift(key === "need" ? pa : supplyPa, key === "need" ? supplyPa : shown.cushion_pa)}
              fontSize={8}
              className="fill-current"
            >
              {p(key, { pa: n(pa, paDigits(pa)) })}
            </text>
          </g>
        ))}
    </svg>
  );
}

/** The trick's chart, in its own units: speed from 1 cm/s to 5 m/s and force
 *  from 10⁻⁷ to 1 N, both logarithmic. */
const CHART = {
  width: 360,
  height: 220,
  left: 46,
  right: 300,
  top: 14,
  bottom: 190,
  vLow: 0.01,
  vHigh: 5,
  fLow: 1e-7,
  fHigh: 1,
};

/** The forces that brake the page's puck against its speed: the bare table's
 *  friction, the same at every speed; the film's, growing as the speed; the
 *  air in front's, as its square; and the film and the air together. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.hover.trick.${key}`);
  const puck = PRESETS.puck;
  const xOf = (v: number) =>
    CHART.left + (Math.log10(v / CHART.vLow) / Math.log10(CHART.vHigh / CHART.vLow)) * (CHART.right - CHART.left);
  const yOf = (f: number) =>
    CHART.bottom - (Math.log10(f / CHART.fLow) / Math.log10(CHART.fHigh / CHART.fLow)) * (CHART.bottom - CHART.top);
  const speeds = Array.from({ length: 41 }, (_, i) => CHART.vLow * (CHART.vHigh / CHART.vLow) ** (i / 40));
  const at = speeds.map((v) => drags(puck, START_SUPPLY_PA, v));
  // A force below the chart's floor is left out, not drawn along the floor: the
  // air in front's at a centimetre a second is a fifth of it.
  const line = (pick: (k: number) => number) =>
    speeds
      .flatMap((v, k) => (pick(k) >= CHART.fLow ? [`${xOf(v).toFixed(1)},${yOf(pick(k)).toFixed(1)}`] : []))
      .join(" ");
  const series = [
    { key: "friction", points: line((k) => at[k].friction_n), hue: BARE_HUE, end: at[40].friction_n },
    { key: "film", points: line((k) => at[k].film_n), hue: AIR_HUE, end: at[40].film_n },
    { key: "front", points: line((k) => at[k].front_n), hue: DISC_HUE, end: at[40].front_n },
    { key: "total", points: line((k) => at[k].cushion_n), hue: TOTAL_HUE, end: at[40].cushion_n },
  ];
  const push = figures(puck, START_SUPPLY_PA, START_PUSH_M_S);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hover.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1e-6, 1e-4, 1e-2, 1].map((f, i) => (
        <g key={f}>
          <line x1={CHART.left} y1={yOf(f)} x2={CHART.right} y2={yOf(f)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 4} y={yOf(f) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {["10⁻⁶", "10⁻⁴", "10⁻²", "1"][i]}
          </text>
        </g>
      ))}
      {[0.01, 0.1, 1].map((v) => (
        <g key={v}>
          <line x1={xOf(v)} y1={CHART.top} x2={xOf(v)} y2={CHART.bottom} stroke="currentColor" strokeOpacity={0.2} />
          <text x={xOf(v)} y={CHART.bottom + 11} fontSize={8} textAnchor="middle" className="fill-current">
            {formatNumber(v, v < 0.1 ? 2 : v < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={xOf(START_PUSH_M_S)}
        y1={yOf(push.friction_n)}
        x2={xOf(START_PUSH_M_S)}
        y2={yOf(push.cushion_n)}
        stroke="currentColor"
        strokeDasharray="3 2"
      />
      {series.map((s) => (
        <g key={s.key}>
          <polyline points={s.points} fill="none" stroke={hue(s.hue)} strokeWidth={s.key === "total" ? 2.2 : 1.6} />
          <text x={CHART.right + 4} y={yOf(s.end) + (s.key === "total" ? -3 : 6)} fontSize={8} className="fill-current">
            {p(s.key)}
          </text>
        </g>
      ))}
      <text x={CHART.left} y={CHART.top - 4} fontSize={8} className="fill-current">
        {p("axis_force")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={8} textAnchor="end" className="fill-current">
        {p("axis_speed")}
      </text>
    </svg>
  );
}
