/**
 * The drawings of the page of the ship that sails with cylinders: `ShipView`, `PowerChart`, `TrickView`.
 *
 * Apart from `flettner-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `flettner-sections.tsx` the text below it, and this file the drawings. Winds, forces and powers are the port's
 * (`simulate/flettner.ts`). The ship is a sketch, its drums drawn too wide and turning five times too slowly, and the
 * caption says so. The air round the drum in `TrickView` is a sketch as well.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  HP_W,
  KNOT_M_S,
  ROTOR_TRIAL_HP,
  TURNS_MIN,
  type FlettnerFigures,
  type Trip,
} from "./simulate/flettner";
import { STAGE, VIEW_FRAME } from "./stage";

const WIND_HUE = 0;
const FORCE_HUE = 1;
const DRUM_HUE = 2;
const PROPELLER_HUE = 4;
/** Words that a line may cross stand on a rim of the drawing's own ground. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

const f1 = (v: number) => v.toFixed(1);
type Point = readonly [number, number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

/** The ship from above, bow to the right: its middle line, its two drums, where the forces start. */
const SCENE = { width: 480, height: 304, y: 155, drums: [128, 372], drum: 17, force: 248 } as const;
/** The wind's two arrows, and how far they reach from their middle. */
const ROSE = { x: 66, y: 74, r: 48 } as const;
/** Pixels for a kilonewton; pixels for a metre of water or air, a second. */
const KN_PX = 2.3;
const FLOW_PX = 12;
/** The drums turn this much slower than they do: at 150 turns a minute half a turn a second. */
const SLOWED = 0.2;
/** The dashes of the water going by, and the grid the wind's strokes start from. */
const WATER = { dash: "22 34", length: 56, rows: [112, 198] } as const;
const GRID = { across: 90, down: 76, columns: 6, rows: 5 } as const;

/** An arrow's head at `to`, coming along (`dx`, `dy`). */
function Head({ to, dx, dy, fill }: { to: Point; dx: number; dy: number; fill: string }) {
  const long = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / long, dy / long];
  const back = (side: number): Point => [to[0] - 9 * ux - side * 4.5 * uy, to[1] - 9 * uy + side * 4.5 * ux];
  return <polygon points={line([to, back(1), back(-1)])} fill={fill} />;
}

function Arrow({ from, to, stroke, width = 3 }: { from: Point; to: Point; stroke: string; width?: number }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 2) return null;
  // The line ends inside the head, so that a wide one does not stick out at the tip.
  const end = Math.max(0, long - 6) / long;
  return (
    <g>
      <line
        x1={from[0]}
        y1={from[1]}
        x2={from[0] + dx * end}
        y2={from[1] + dy * end}
        stroke={stroke}
        strokeWidth={width}
      />
      <Head to={to} dx={dx} dy={dy} fill={stroke} />
    </g>
  );
}

/** Which way a wind blows on the drawing, coming from `deg` off the bow on the upper side. */
const blows = (deg: number): Point => {
  const a = (deg * Math.PI) / 180;
  return [-Math.cos(a), Math.sin(a)];
};

/** Strokes that drift with the wind felt on board. */
function Air({ shown, now }: { shown: FlettnerFigures; now: number }) {
  const { felt_m_s: felt, felt_deg: deg } = shown.push;
  const [dx, dy] = blows(deg);
  const [wide, high] = [GRID.across * GRID.columns, GRID.down * GRID.rows];
  const wrap = (v: number, all: number) => ((v % all) + all) % all;
  const gone = felt * FLOW_PX * now;
  return (
    <g stroke="currentColor" strokeOpacity={0.28} strokeWidth={1.5}>
      {Array.from({ length: GRID.columns * GRID.rows }, (_, i) => {
        const [column, row] = [i % GRID.columns, Math.floor(i / GRID.columns)];
        const x = wrap(GRID.across * (column + 0.5 * (row % 2)) + dx * gone, wide) - 30;
        const y = wrap(GRID.down * (row + 0.3 * (column % 2)) + dy * gone, high) - 38;
        return <line key={i} x1={x} y1={y} x2={x + 18 * dx} y2={y + 18 * dy} />;
      })}
    </g>
  );
}

/** A drum from above, with a spoke that shows its turning and an arrow round it that shows which way. */
function Drum({ x, trip, now }: { x: number; trip: Trip; now: number }) {
  const hue = useChartHue();
  const angle = (6 * trip.turns_min * SLOWED * now) % 360;
  const way = Math.sign(trip.turns_min);
  const r = SCENE.drum + 6;
  // Half round over the top, from the one side to the other.
  const [from, to]: [Point, Point] = [
    [x - way * r, SCENE.y],
    [x + way * r, SCENE.y],
  ];
  return (
    <g>
      <circle cx={x} cy={SCENE.y} r={SCENE.drum} fill="var(--bg-surface-2)" stroke={hue(DRUM_HUE)} strokeWidth={3} />
      <line
        x1={x}
        y1={SCENE.y}
        x2={x}
        y2={SCENE.y - SCENE.drum + 2}
        stroke={hue(DRUM_HUE)}
        strokeWidth={3}
        transform={`rotate(${f1(angle)} ${x} ${SCENE.y})`}
      />
      {way !== 0 && (
        <g>
          <path
            d={`M${line([from])} A${r},${r} 0 0 ${way > 0 ? 1 : 0} ${line([to])}`}
            fill="none"
            stroke={hue(DRUM_HUE)}
            strokeWidth={1.8}
          />
          <Head to={[to[0], to[1] + 5]} dx={0} dy={1} fill={hue(DRUM_HUE)} />
        </g>
      )}
    </g>
  );
}

/** The wind over the water and the wind felt on board, both pointing at one middle. */
function Rose({ trip, shown }: { trip: Trip; shown: FlettnerFigures }) {
  const hue = useChartHue();
  const from = (deg: number): Point => {
    const [dx, dy] = blows(deg);
    return [ROSE.x - ROSE.r * dx, ROSE.y - ROSE.r * dy];
  };
  return (
    <g>
      <Arrow from={from(trip.wind_deg)} to={[ROSE.x, ROSE.y]} stroke="currentColor" width={5} />
      <Arrow from={from(shown.push.felt_deg)} to={[ROSE.x, ROSE.y]} stroke={hue(WIND_HUE)} width={2.5} />
    </g>
  );
}

/** The colours' words: the two winds above the ship, the two forces under it. */
function Words() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.flettner.scene.${key}`);
  const entries = [
    { key: "wind", x: 170, y: 22, stroke: "currentColor", width: 5 },
    { key: "felt", x: 170, y: 44, stroke: hue(WIND_HUE), width: 2.5 },
    { key: "thrust", x: 14, y: 291, stroke: hue(FORCE_HUE), width: 4 },
    { key: "side", x: 250, y: 291, stroke: hue(PROPELLER_HUE), width: 4 },
  ];
  return (
    <g>
      {entries.map(({ key, x, y, stroke, width }) => (
        <g key={key}>
          <line x1={x} y1={y - 5} x2={x + 22} y2={y - 5} stroke={stroke} strokeWidth={width} />
          <text x={x + 29} y={y} fontSize={14} className="fill-current" {...RIM}>
            {s(key)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The ship from above, `now` seconds on: the wind over it, the water going by, its drums turning, the forces. */
export function ShipView({ trip, shown, now }: { trip: Trip; shown: FlettnerFigures; now: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { y, force } = SCENE;
  const gone = (shown.speed_kn * KNOT_M_S * FLOW_PX * now) % WATER.length;
  const [ahead, athwart] = [(KN_PX * shown.push.thrust_n) / 1000, (KN_PX * shown.push.side_n) / 1000];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flettner.view_ship")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Air shown={shown} now={now} />
      {WATER.rows.map((row) => (
        <line
          key={row}
          x1={0}
          y1={row}
          x2={SCENE.width}
          y2={row}
          stroke={hue(WIND_HUE)}
          strokeOpacity={0.5}
          strokeWidth={2}
          strokeDasharray={WATER.dash}
          strokeDashoffset={f1(gone)}
        />
      ))}
      <path
        d={`M88,${y - 25} L352,${y - 30} Q420,${y - 24} 458,${y} Q420,${y + 24} 352,${y + 30} L88,${y + 25} Q78,${y} 88,${y - 25} Z`}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {SCENE.drums.map((x) => (
        <Drum key={x} x={x} trip={trip} now={now} />
      ))}
      <Arrow from={[force, y]} to={[force, y + athwart]} stroke={hue(PROPELLER_HUE)} width={4} />
      <Arrow from={[force, y]} to={[force + ahead, y]} stroke={hue(FORCE_HUE)} width={4} />
      <circle cx={force} cy={y} r={3.5} fill="currentColor" />
      <Rose trip={trip} shown={shown} />
      <Words />
    </svg>
  );
}

/** The chart of the two powers over the turns a minute, and the turns it is worked out for. */
const CHART = { width: 480, height: 300, left: 66, right: 466, top: 78, bottom: 246 } as const;
const TURNS = Array.from({ length: 61 }, (_, i) => TURNS_MIN[0] + 5 * i);
/** What turned the drums on the trial trip, kW. */
const TRIAL_KW = (ROTOR_TRIAL_HP * HP_W) / 1000;
/** The scale never shows less than this, kW, so that the trial's line stands in it. */
const LEAST_KW = 40;

/** A round step that gives the scale three to five lines. */
function stepOf(most: number): number {
  return [10, 20, 50, 100, 200].find((step) => most / step <= 5) ?? 500;
}

/** What the drums' motor takes, and what a propeller would need for the speed they give, at this wind. */
export function PowerChart({ trip, shown }: { trip: Trip; shown: FlettnerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.flettner.chart.${key}`);
  const { wind_m_s, wind_deg } = trip;
  const rows = useMemo(
    () => TURNS.map((turns_min) => ({ turns_min, at: figures({ wind_m_s, wind_deg, turns_min }) })),
    [wind_m_s, wind_deg],
  );
  const most = 1.08 * Math.max(LEAST_KW, ...rows.map(({ at }) => Math.max(at.propeller_w, at.motor_w) / 1000));
  const step = stepOf(most);
  const x = (turns: number) =>
    CHART.left + ((turns - TURNS_MIN[0]) / (TURNS_MIN[1] - TURNS_MIN[0])) * (CHART.right - CHART.left);
  const y = (kw: number) => CHART.bottom - (kw / most) * (CHART.bottom - CHART.top);
  const series = [
    { key: "propeller", stroke: hue(PROPELLER_HUE), of: (at: FlettnerFigures) => at.propeller_w / 1000 },
    { key: "motor", stroke: hue(DRUM_HUE), of: (at: FlettnerFigures) => at.motor_w / 1000 },
  ];
  const legend = [...series, { key: "trial", stroke: "currentColor" }];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.flettner.view_power")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {legend.map(({ key, stroke }, i) => (
        <g key={key}>
          <line
            x1={12}
            y1={17 + 20 * i}
            x2={36}
            y2={17 + 20 * i}
            stroke={stroke}
            strokeWidth={2.5}
            strokeDasharray={key === "trial" ? "5 4" : undefined}
          />
          <text x={43} y={22 + 20 * i} fontSize={14} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => step * i).map((kw) => (
        <g key={kw}>
          <line x1={CHART.left} y1={y(kw)} x2={CHART.right} y2={y(kw)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 6} y={y(kw) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(kw, 0, locale)}\u00a0kW`}
          </text>
        </g>
      ))}
      {[-100, 0, 100].map((turns) => (
        <g key={turns}>
          <line
            x1={x(turns)}
            y1={CHART.top}
            x2={x(turns)}
            y2={CHART.bottom}
            stroke="currentColor"
            strokeOpacity={turns === 0 ? 0.5 : 0.2}
          />
          <text x={x(turns)} y={CHART.bottom + 19} fontSize={14} textAnchor="middle" className="fill-current">
            {formatNumber(turns, 0, locale)}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {c("turns")}
      </text>
      <line
        x1={CHART.left}
        y1={y(TRIAL_KW)}
        x2={CHART.right}
        y2={y(TRIAL_KW)}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      {series.map(({ key, stroke, of }) => (
        <polyline
          key={key}
          points={line(rows.map(({ turns_min, at }): Point => [x(turns_min), y(of(at))]))}
          fill="none"
          stroke={stroke}
          strokeWidth={2.5}
        />
      ))}
      {series.map(({ key, stroke, of }) => (
        <circle
          key={key}
          cx={x(trip.turns_min)}
          cy={y(of(shown))}
          r={5.5}
          fill={stroke}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      ))}
    </svg>
  );
}

/** The sketch: a drum from above, the wind from the top, turning clockwise. */
const TRICK = { width: 440, height: 232, x: 214, y: 108, r: 34 } as const;
/** The air's ways: two on the side that runs with the wind, two on the other. */
const STREAMS = [
  "M220,0 C222,40 256,64 256,108 C256,150 216,178 120,226",
  "M250,0 C252,50 276,70 275,112 C273,160 226,192 160,230",
  "M190,0 C190,36 170,66 170,100 C168,140 130,172 66,204",
  "M140,0 C142,40 134,74 126,100 C114,134 86,158 34,180",
] as const;

/** Why the drum is pushed ahead: it drags the air round, and the air leaves to the one side. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.flettner.scene.${key}`);
  const { x, y, r } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.flettner.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STREAMS.map((d) => (
        <path key={d} d={d} fill="none" stroke={hue(WIND_HUE)} strokeWidth={1.8} />
      ))}
      <Head to={[118, 227]} dx={-2} dy={1} fill={hue(WIND_HUE)} />
      <Head to={[32, 181]} dx={-2.4} dy={1} fill={hue(WIND_HUE)} />
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke={hue(DRUM_HUE)} strokeWidth={3} />
      <path d={`M${x - 18},${y} A18,18 0 0 1 ${x + 18},${y}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <Head to={[x + 18, y + 7]} dx={0} dy={1} fill="currentColor" />
      <Arrow from={[x + r + 2, y]} to={[x + 114, y]} stroke={hue(FORCE_HUE)} width={4.5} />
      <text x={x + 120} y={y + 5} fontSize={14} fontWeight={600} fill={hue(FORCE_HUE)}>
        {s("push")}
      </text>
      <text x={286} y={50} fontSize={14} className="fill-current">
        {s("fast")}
      </text>
      <text x={122} y={50} fontSize={14} textAnchor="end" className="fill-current">
        {s("slow")}
      </text>
    </svg>
  );
}
