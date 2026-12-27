/**
 * The drawings of the brown crust's page: `LoafView` and `PaceView`.
 *
 * Apart from `crust-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `crust-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/crust.ts`); the
 * dough's colours are drawn freely, from pale to nearly black.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOIL_C, DEPTH_MM, timesFaster, type Moment, type Setup } from "./simulate/crust";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const HEAT_HUE = 3;

/** The dough's colour at naught, a third, two thirds of the way and at its end. */
const SHADES = [
  [243, 231, 201],
  [217, 160, 80],
  [138, 75, 28],
  [52, 26, 12],
] as const;

function shade(brown: number): string {
  const at = Math.min(1, Math.max(0, brown)) * (SHADES.length - 1);
  const i = Math.min(SHADES.length - 2, Math.floor(at));
  const mixed = SHADES[i].map((from, c) => Math.round(from + (SHADES[i + 1][c] - from) * (at - i)));
  return `rgb(${mixed.join(",")})`;
}

/** Keeps words readable where a line runs behind them. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

const VIEW = { width: 460, height: 330 } as const;
/** The temperature above, the cut loaf below, over the same depth. */
const PLOT = { face: 104, middle: 444, axis: 48, top: 38, foot: 204, most: 260 } as const;
const LOAF = { top: 230, foot: 288 } as const;
const depthX = (mm: number) => PLOT.face + ((PLOT.middle - PLOT.face) * mm) / DEPTH_MM;
const warmY = (celsius: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * celsius) / PLOT.most;
const layerX = (i: number) => depthX(i + 0.5);

/** The loaf cut open: its colour over the depth, and drops where it is still wet. */
function Loaf({ now }: { now: Moment }) {
  const hue = useChartHue();
  const id = useId();
  const stops = [now.surface_brown, ...now.layers_brown];
  return (
    <g>
      <defs>
        <linearGradient id={id}>
          {stops.map((brown, i) => (
            <stop key={i} offset={i === 0 ? 0 : (i - 0.5) / DEPTH_MM} stopColor={shade(brown)} />
          ))}
        </linearGradient>
      </defs>
      <rect
        x={PLOT.face}
        y={LOAF.top}
        width={PLOT.middle - PLOT.face}
        height={LOAF.foot - LOAF.top}
        fill={`url(#${id})`}
      />
      {Array.from({ length: DEPTH_MM / 2 }, (_, i) => 2 * i + 1.5)
        .filter((mm) => mm > now.dry_mm + 0.5)
        .map((mm, i) => (
          <circle key={mm} cx={depthX(mm)} cy={LOAF.top + 14 + (i % 3) * 15} r={3.2} fill={hue(WATER_HUE)} />
        ))}
      <path
        d={`M${PLOT.middle},${LOAF.top} H${PLOT.face} V${LOAF.foot} H${PLOT.middle}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** Oven or water on the left, the loaf from its face to its middle: how hot it is, how brown and how wet. */
export function LoafView({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.crust.scene.${key}`, values);
  const pot = setup.way === "pot";
  const around = pot ? BOIL_C : setup.oven_c;
  const curve = [
    `${PLOT.face},${warmY(now.surface_c)}`,
    ...now.layers_c.map((celsius, i) => `${layerX(i)},${warmY(celsius)}`),
  ];
  const front = now.dry_mm >= 0.05 && now.dry_mm < DEPTH_MM - 0.05 ? depthX(now.dry_mm) : null;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.crust.view_${setup.way}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={13} className="fill-current">
        {s("axis_y")}
      </text>
      <rect
        x={PLOT.axis}
        y={PLOT.top}
        width={PLOT.face - PLOT.axis}
        height={LOAF.foot - PLOT.top}
        fill={hue(pot ? WATER_HUE : HEAT_HUE)}
        fillOpacity={0.18}
      />
      {[0, 100, 200].map((celsius) => (
        <g key={celsius}>
          <line
            x1={PLOT.axis}
            y1={warmY(celsius)}
            x2={PLOT.middle}
            y2={warmY(celsius)}
            stroke={celsius === BOIL_C ? hue(WATER_HUE) : "currentColor"}
            strokeWidth={celsius === BOIL_C ? 2 : 1}
            strokeOpacity={celsius === BOIL_C ? 1 : 0.25}
          />
          <text x={PLOT.axis - 6} y={warmY(celsius) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {celsius}
          </text>
        </g>
      ))}
      {!pot && (
        <>
          <line
            x1={PLOT.axis}
            y1={warmY(around)}
            x2={PLOT.middle}
            y2={warmY(around)}
            stroke={hue(HEAT_HUE)}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <text x={PLOT.middle} y={warmY(around) - 6} fontSize={13} textAnchor="end" className="fill-current">
            {s("oven", { celsius: n(around) })}
          </text>
        </>
      )}
      {front !== null && (
        <path
          d={`M${front},${PLOT.top + 24} V${PLOT.foot} M${front},${LOAF.top} V${LOAF.foot}`}
          stroke={hue(WATER_HUE)}
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
      )}
      <polyline points={curve.join(" ")} fill="none" stroke={hue(HEAT_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={PLOT.face} cy={warmY(now.surface_c)} r={5} fill={hue(HEAT_HUE)} />
      <text x={PLOT.middle} y={warmY(BOIL_C) - 6} fontSize={13} textAnchor="end" className="fill-current" {...HALO}>
        {s(pot ? "pot" : "boils")}
      </text>
      {/* A ground of its own: near the oven's heat or at 100 °C a dashed line ran through the figures. */}
      <rect
        x={PLOT.face + 10}
        y={warmY(now.surface_c) - 20}
        width={52}
        height={15}
        style={{ fill: "var(--bg-surface-2)" }}
      />
      <text
        x={PLOT.face + 12}
        y={warmY(now.surface_c) - 7}
        fontSize={15}
        fontWeight={600}
        className="fill-current"
        {...HALO}
      >
        {`${n(now.surface_c)}\u00a0°C`}
      </text>
      <text x={PLOT.face} y={LOAF.top - 9} fontSize={13} fontWeight={600} className="fill-current">
        {s("dry", { depth: n(now.dry_mm, 1) })}
      </text>
      {now.dry_mm < DEPTH_MM - 0.05 && (
        <text x={PLOT.middle} y={LOAF.top - 9} fontSize={13} textAnchor="end" className="fill-current">
          {s("wet")}
        </text>
      )}
      <Loaf now={now} />
      {[0, 10, 20, 30].map((mm) => (
        <text key={mm} x={depthX(mm)} y={LOAF.foot + 16} fontSize={13} textAnchor="middle" className="fill-current">
          {mm}
        </text>
      ))}
      <text
        x={(PLOT.face + PLOT.middle) / 2}
        y={VIEW.height - 7}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {s("axis_x")}
      </text>
    </svg>
  );
}

const PACE = {
  width: 440,
  height: 306,
  left: 46,
  right: 424,
  top: 34,
  foot: 256,
  least: 60,
  hottest: 210,
  most: 120,
} as const;
const paceX = (celsius: number) =>
  PACE.left + ((PACE.right - PACE.left) * (celsius - PACE.least)) / (PACE.hottest - PACE.least);
const paceY = (times: number) => PACE.foot - ((PACE.foot - PACE.top) * times) / PACE.most;
/** Where wet dough stops, and two temperatures of a crust, °C. */
const MARKS = [100, 160, 200] as const;

/** How many times as fast as at 100 °C crust browns, over its temperature. */
export function PaceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.crust.${key}`);
  const curve = Array.from({ length: (PACE.hottest - PACE.least) / 2 + 1 }, (_, i) => PACE.least + 2 * i);
  return (
    <svg
      viewBox={`0 0 ${PACE.width} ${PACE.height}`}
      role="img"
      aria-label={w("view_pace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={13} className="fill-current">
        {w("pace.axis_y")}
      </text>
      <rect
        x={PACE.left}
        y={PACE.top}
        width={paceX(BOIL_C) - PACE.left}
        height={PACE.foot - PACE.top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.2}
      />
      {[0, 50, 100].map((times) => (
        <g key={times}>
          <line
            x1={PACE.left}
            y1={paceY(times)}
            x2={PACE.right}
            y2={paceY(times)}
            stroke="currentColor"
            strokeOpacity={times === 0 ? 1 : 0.2}
          />
          <text x={PACE.left - 6} y={paceY(times) + 4} fontSize={12.5} textAnchor="end" className="fill-current">
            {times}
          </text>
        </g>
      ))}
      <text x={PACE.left + 6} y={PACE.top + 40} fontSize={13} className="fill-current">
        {w("pace.wet")}
      </text>
      <text x={paceX(BOIL_C) + 8} y={PACE.top + 40} fontSize={13} className="fill-current">
        {w("pace.dry")}
      </text>
      <polyline
        points={curve.map((celsius) => `${paceX(celsius)},${paceY(timesFaster(celsius))}`).join(" ")}
        fill="none"
        stroke={hue(HEAT_HUE)}
        strokeWidth={3}
      />
      {MARKS.map((celsius) => {
        const times = timesFaster(celsius);
        return (
          <g key={celsius}>
            <circle cx={paceX(celsius)} cy={paceY(times)} r={4.5} className="fill-current" />
            <text
              x={paceX(celsius) - 9}
              y={paceY(times) - 8}
              fontSize={14}
              fontWeight={600}
              textAnchor="end"
              className="fill-current"
            >
              {`${formatNumber(times, 0, locale)}\u00a0×`}
            </text>
          </g>
        );
      })}
      {[60, 100, 160, 200].map((celsius) => (
        <text
          key={celsius}
          x={paceX(celsius)}
          y={PACE.foot + 17}
          fontSize={12.5}
          textAnchor="middle"
          className="fill-current"
        >
          {celsius}
        </text>
      ))}
      <text
        x={(PACE.left + PACE.right) / 2}
        y={PACE.foot + 38}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("pace.axis_x")}
      </text>
    </svg>
  );
}
