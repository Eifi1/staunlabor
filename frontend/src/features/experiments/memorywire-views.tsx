/**
 * The drawings of the page of the wire that remembers: `WireView`, `BendChart` and `CycleView`.
 *
 * Apart from `memorywire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `memorywire-sections.tsx` the text below it, and this file the drawings. The bend, the shares of the layers and the curve are the port's
 * (`simulate/memorywire.ts`); how strongly a layer leans, which layers turn first and how thick the wire is drawn are the picture's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANGLE_DEG, moment, STEPS, type Moment, type Setup, type WireFigures } from "./simulate/memorywire";
import { STAGE, VIEW_FRAME } from "./stage";

const TURNED_HUE = 1;
const TWINNED_HUE = 0;
const WATER_HUE = 0;
const CELLS = 5;

/** Layers of a crystal, one above the other: the turned ones at the foot, then those leaning to and fro, then the upright ones. */
function Layers(props: {
  x: number;
  foot: number;
  cell: number;
  tall: number;
  rows: number;
  turned: number;
  twinned: number;
}) {
  const { x, foot, cell, tall, rows, turned, twinned } = props;
  const hue = useChartHue();
  const one = Math.round(rows * turned);
  const two = Math.round(rows * (turned + twinned));
  const lean = tall * 0.3;
  // Each layer begins where the one below it ended, so the block leans as a whole only where all its layers lean one way.
  const shifts = Array.from({ length: rows }, (_, i) => {
    if (i < one) return lean;
    if (i < two) return (i - one) % 2 === 0 ? lean : -lean;
    return 0;
  });
  return (
    <g data-testid="layers" data-turned={one} data-twinned={two - one}>
      {shifts.map((shift, i) => {
        const from = x + shifts.slice(0, i).reduce((sum, s) => sum + s, 0);
        const y = foot - tall * i;
        const wide = CELLS * cell;
        const fill = i < one ? hue(TURNED_HUE) : i < two ? hue(TWINNED_HUE) : "none";
        const walls = Array.from({ length: CELLS + 1 }, (_, k) => {
          return `M${from + cell * k},${y} L${from + cell * k + shift},${y - tall}`;
        });
        return (
          <g key={i}>
            <path
              d={`M${from},${y} h${wide} l${shift},${-tall} h${-wide} Z`}
              fill={fill}
              fillOpacity={0.45}
              stroke="currentColor"
            />
            <path d={walls.join(" ")} stroke="currentColor" fill="none" />
          </g>
        );
      })}
    </g>
  );
}

const VIEW = { width: 360, height: 304 } as const;
/** The wire's middle, its drawn length, how high it hangs outside the water and in it. */
const WIRE = { x: 97, length: 150, free: 88, sunk: 200, thick: 6 } as const;
const GLASS = { left: 14, right: 180, top: 112, water: 130, foot: 230 } as const;
const ROWS = { x: 14, y: 254, step: 19 } as const;
/** How much of the last step passes while the wire is lowered into the water. */
const LOWERED = 0.15;

/** A wire of one length bent to an even arc, its middle at `(x, y)`, its ends up. */
function arc(x: number, y: number, angleDeg: number): string {
  const half = (angleDeg * Math.PI) / 360;
  if (half < 0.005) return `M${x - WIRE.length / 2},${y} H${x + WIRE.length / 2}`;
  const radius = WIRE.length / (2 * half);
  const across = radius * Math.sin(half);
  const up = y - radius * (1 - Math.cos(half));
  const large = angleDeg > 180 ? 1 : 0;
  return `M${(x - across).toFixed(2)},${up.toFixed(2)} A${radius.toFixed(2)},${radius.toFixed(2)} 0 ${large} 0 ${(x + across).toFixed(2)},${up.toFixed(2)}`;
}

/** The wire over a glass of warm water, or in it, and beside it the layers of its crystal. */
export function WireView({ setup, now, step }: { setup: Setup; now: Moment; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.memorywire.scene.${key}`, values);
  const n = (value: number) => formatNumber(Math.round(value), 0, locale);
  const down = Math.min(1, Math.max(0, step - 2) / LOWERED);
  const y = WIRE.free + (WIRE.sunk - WIRE.free) * down;
  const rows = [
    { key: "turned", fill: hue(TURNED_HUE), share: now.turned },
    { key: "twinned", fill: hue(TWINNED_HUE), share: now.twinned },
    { key: "upright", fill: "none", share: 1 - now.turned - now.twinned },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.memorywire.view_wire")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={21} fontSize={13} fontWeight={600} className="fill-current">
        {s("wire", { celsius: n(now.celsius), angle: n(now.angle_deg) })}
      </text>
      <text x={204} y={21} fontSize={13} className="fill-current">
        {s("layers")}
      </text>
      <rect
        x={GLASS.left}
        y={GLASS.water}
        width={GLASS.right - GLASS.left}
        height={GLASS.foot - GLASS.water}
        fill={hue(WATER_HUE)}
        fillOpacity={0.18}
      />
      <path
        d={`M${GLASS.left},${GLASS.top} V${GLASS.foot} H${GLASS.right} V${GLASS.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={WIRE.x} y={GLASS.foot - 8} fontSize={13} textAnchor="middle" className="fill-current">
        {s("water", { celsius: n(setup.bath_c) })}
      </text>
      <path
        d={arc(WIRE.x, y, now.angle_deg)}
        fill="none"
        stroke="currentColor"
        strokeWidth={WIRE.thick}
        strokeLinecap="round"
        data-testid="wire"
      />
      <Layers x={204} foot={228} cell={17} tall={16} rows={12} turned={now.turned} twinned={now.twinned} />
      {rows.map(({ key, fill, share }, i) => (
        <g key={key}>
          <rect
            x={ROWS.x}
            y={ROWS.y - 6 + ROWS.step * i}
            width={18}
            height={12}
            fill={fill}
            fillOpacity={0.45}
            stroke="currentColor"
          />
          <text x={ROWS.x + 26} y={ROWS.y + 5 + ROWS.step * i} fontSize={13} className="fill-current">
            {s(key, { share: n(100 * share) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 250, left: 46, right: 344, top: 34, foot: 200 } as const;
/** Points of the curve to a step. */
const POINTS = 40;

/** The stress in the outermost fibre against the bend: the whole way of this setting thin, what is done of it thick. */
export function BendChart({ setup, shown, step }: { setup: Setup; shown: WireFigures; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.memorywire.chart.${key}`);
  const most = 100 * Math.ceil(shown.stress_mpa / 100);
  const chartX = (angle: number) => CHART.left + ((CHART.right - CHART.left) * angle) / ANGLE_DEG[1];
  const chartY = (mpa: number) => CHART.foot - ((CHART.foot - CHART.top) * mpa) / most;
  const point = (at: number) => {
    const { angle_deg, stress_mpa } = moment(setup, at);
    return `${chartX(angle_deg).toFixed(1)},${chartY(stress_mpa).toFixed(1)}`;
  };
  const way = (end: number) =>
    [...Array.from({ length: STEPS * POINTS }, (_, i) => i / POINTS).filter((at) => at < end), end]
      .map(point)
      .join(" ");
  const [x, y] = point(step).split(",");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.memorywire.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {[0, most / 2, most].map((mpa) => (
        <g key={mpa}>
          <line
            x1={CHART.left}
            y1={chartY(mpa)}
            x2={CHART.right}
            y2={chartY(mpa)}
            stroke="currentColor"
            strokeOpacity={mpa === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(mpa) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(mpa, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={way(STEPS)} fill="none" stroke="currentColor" strokeDasharray="4 4" />
      <polyline points={way(step)} fill="none" stroke={hue(TURNED_HUE)} strokeWidth={3.5} />
      <circle cx={x} cy={y} r={5} fill={hue(TURNED_HUE)} data-testid="now" />
      {[0, 90, 180, 270].map((angle) => (
        <text
          key={angle}
          x={chartX(angle)}
          y={CHART.foot + 18}
          fontSize={13}
          textAnchor={angle === 270 ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(angle, 0, locale)}°`}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const CYCLE = { width: 360, height: 176, foot: 114 } as const;
const STATES = [
  { key: "warm", x: 22, turned: 0, twinned: 0 },
  { key: "cold", x: 144, turned: 0, twinned: 1 },
  { key: "bent", x: 256, turned: 1, twinned: 0 },
] as const;

/** The same few layers warm, cold and bent, with the way back from bent to warm. */
export function CycleView() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.memorywire.cycle.${key}`);
  const arrow = (x: number, y: number, way: 1 | -1) => `M${x - 6 * way},${y - 5} L${x},${y} L${x - 6 * way},${y + 5}`;
  return (
    <svg
      viewBox={`0 0 ${CYCLE.width} ${CYCLE.height}`}
      role="img"
      aria-label={t("experiments.memorywire.view_cycle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STATES.map(({ key, x, turned, twinned }) => (
        <g key={key}>
          <text x={x + 32} y={20} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
            {w(key)}
          </text>
          <Layers x={x} foot={CYCLE.foot} cell={13} tall={13} rows={6} turned={turned} twinned={twinned} />
        </g>
      ))}
      <path
        d={`M98,75 H132 ${arrow(132, 75, 1)} M218,75 H248 ${arrow(248, 75, 1)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d={`M288,122 V138 H54 V122 M49,128 L54,122 L59,128`} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={171} y={160} fontSize={13} textAnchor="middle" className="fill-current">
        {w("back")}
      </text>
    </svg>
  );
}
