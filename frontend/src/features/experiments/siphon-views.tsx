/**
 * The drawings of the siphon's page: `SceneView`, `PressureChart`, `WallView`, `CupView`.
 *
 * The page (`siphon-page.tsx`) holds the state and the play,
 * `siphon-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/siphon.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  airPa,
  figures,
  INLET_M,
  lengthM,
  profile,
  riserM,
  VAPOUR_PA,
  type Hose,
  type Regime,
  type SiphonFigures,
} from "./simulate/siphon";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const LIMIT_HUE = 1;

/** What the hose is seen to do: what a full one does, or that it is not filled. */
export type Shown = Regime | "empty";

/** The scene in its own units: the full surface's height, the tank, the hose's two legs. */
const SCENE = {
  width: 400,
  height: 344,
  surface: 212,
  tankLeft: 40,
  tankRight: 166,
  tankBottom: 280,
  up: 130,
  down: 240,
  floor: 338,
  bend: 12,
} as const;

/** Where a height above the full surface is drawn (negative below it). Tall crests are pressed together, so
 *  that 20 cm and 12 m both fit; the caption says so. Under water, down to the inlet, it is to scale. */
function heightY(m: number): number {
  if (m >= 0) return SCENE.surface - 168 * (m / 12) ** 0.4;
  const deep = -m;
  if (deep <= INLET_M) return SCENE.surface + 60 * (deep / INLET_M);
  return SCENE.surface + 60 + 40 * Math.min(1, (deep - INLET_M) / 1.8) ** 0.6;
}

/** The hose's middle line from its inlet over the crest to its outlet. */
function hosePath(crest: number, outlet: number): string {
  const { up, down, bend } = SCENE;
  const inlet = heightY(-INLET_M);
  // The outlet may hang close under the crest: the second bend then takes what room there is.
  const last = Math.min(bend, outlet - crest);
  return (
    `M${up},${inlet} V${crest + bend} Q${up},${crest} ${up + bend},${crest} ` +
    `H${down - last} Q${down},${crest} ${down},${crest + last} V${outlet}`
  );
}

/** The water in the hose: all of it, its two parted columns, or only what stands in the empty one. */
function HoseWater({ hose, shown, now, moved }: { hose: Hose; shown: Shown; now: SiphonFigures; moved: number }) {
  const hue = useChartHue();
  const { up, down } = SCENE;
  const crest = heightY(hose.crest_m);
  const outlet = heightY(-hose.fall_m);
  const inlet = heightY(-INLET_M);
  const drop = hose.fall_m - now.head_m;
  const water = { fill: "none", stroke: hue(WATER_HUE), strokeWidth: 8 };
  if (shown === "dry") return null;
  if (shown === "empty" || shown === "back") return <path d={`M${up},${inlet} V${heightY(-drop)}`} {...water} />;
  const pool = <path d={`M${down},${heightY(now.pool_m - hose.fall_m)} V${outlet}`} {...water} />;
  if (shown === "parts") {
    return (
      <g>
        <path d={`M${up},${inlet} V${heightY(now.limit_m - drop)}`} {...water} />
        {pool}
      </g>
    );
  }
  const line = hosePath(crest, outlet);
  const drift = { strokeDasharray: "7 15", strokeDashoffset: -((moved * 60) % 22) };
  if (shown === "boils") {
    // Whole up to the crest, then falling in drops to the pool.
    return (
      <g>
        <path d={hosePath(crest, crest + SCENE.bend)} {...water} />
        <path d={`M${down},${crest + SCENE.bend} V${outlet}`} {...water} strokeWidth={4} {...drift} />
        {pool}
      </g>
    );
  }
  return (
    <g>
      <path d={line} {...water} />
      {shown === "runs" && <path d={line} fill="none" stroke="var(--bg-surface-2)" strokeWidth={2.5} {...drift} />}
    </g>
  );
}

/** A height between two lines, with its length beside it. */
function Measure({ x, from, to, text, left }: { x: number; from: number; to: number; text: string; left?: boolean }) {
  return (
    <g>
      <path
        d={`M${x - 4},${from} h8 M${x - 4},${to} h8 M${x},${from} V${to}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.3}
      />
      <text
        x={left ? x - 8 : x + 8}
        y={(from + to) / 2 + 4}
        textAnchor={left ? "end" : "start"}
        className="fill-current"
      >
        {text}
      </text>
    </g>
  );
}

/** The tank on its table, its water at `level`, and the bucket on the floor. */
function Vessels({ level, caught }: { level: number; caught: number }) {
  const hue = useChartHue();
  const { tankLeft: a, tankRight: b, tankBottom: bottom, down, floor, surface } = SCENE;
  const bucket = 17 * caught;
  return (
    <g>
      <rect x={a} y={level} width={b - a} height={bottom - level} fill={hue(WATER_HUE)} fillOpacity={0.35} />
      <rect x={down - 28} y={floor - 2 - bucket} width={56} height={bucket} fill={hue(WATER_HUE)} fillOpacity={0.35} />
      <g fill="none" stroke="currentColor" strokeWidth={3}>
        <path d={`M${a},${surface - 14} V${bottom} H${b} V${surface - 14}`} />
        <path d={`M${a - 14},${bottom + 3} H${b + 14} M${a},${bottom + 3} V${floor} M${b},${bottom + 3} V${floor}`} />
        <path d={`M${down - 29},${floor - 21} V${floor} H${down + 29} V${floor - 21}`} />
      </g>
      <line x1={8} y1={floor} x2={SCENE.width - 8} y2={floor} stroke="currentColor" />
    </g>
  );
}

/**
 * The tank, the hose over its rim with the water in it, the bucket below; the
 * crest's height above the water and the outlet's depth below it; and, dashed,
 * how high the air can carry water here.
 */
export function SceneView({ hose, drop, shown, moved }: { hose: Hose; drop: number; shown: Shown; moved: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = figures(hose, drop);
  const { down, floor, tankRight, width } = SCENE;
  const crest = heightY(hose.crest_m);
  const outlet = heightY(-hose.fall_m);
  const level = heightY(-drop);
  const limit = heightY(now.limit_m - drop);
  const word = (key: string, value: number, digits: number) =>
    t(`experiments.siphon.scene.${key}`, { v: formatNumber(value, digits, locale) });
  const metres = (m: number) => `${formatNumber(Math.abs(m), 2, locale)} m`;
  const pours = shown === "runs" || shown === "boils";
  const full = pours || shown === "parts" || shown === "level";
  return (
    <svg
      viewBox={`0 0 ${width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.siphon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Vessels level={level} caught={drop / INLET_M} />
      {pours && <line x1={down} y1={outlet} x2={down} y2={floor - 3} stroke={hue(WATER_HUE)} strokeWidth={4} />}
      <g fill="none" strokeLinejoin="round">
        <path d={hosePath(crest, outlet)} stroke="currentColor" strokeWidth={13} />
        <path d={hosePath(crest, outlet)} stroke="var(--bg-surface-2)" strokeWidth={9.5} />
      </g>
      <HoseWater hose={hose} shown={shown} now={now} moved={moved} />
      <path
        d={`M${tankRight + 4},${level} H${down - 9} M${down + 9},${level} H${down + 28}`}
        stroke="currentColor"
        strokeDasharray="3 4"
      />
      <line
        x1={down + 12}
        y1={limit}
        x2={width - 8}
        y2={limit}
        stroke={hue(LIMIT_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {word("air", now.air_pa / 1000, 1)}
        </text>
        <text x={width - 8} y={limit - 6} textAnchor="end">
          {word("limit", now.limit_m, 2)}
        </text>
        {full && (
          <text x={(SCENE.up + down) / 2} y={crest - 12} textAnchor="middle">
            {word("crest", now.crest_pa / 1000, 1)}
          </text>
        )}
        <Measure x={108} from={crest} to={level} text={metres(now.rise_m)} left />
        {Math.abs(outlet - level) > 6 && <Measure x={down + 24} from={level} to={outlet} text={metres(now.head_m)} />}
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 340, height: 196, left: 36, right: 328, top: 28, base: 160 } as const;

/**
 * The water's absolute pressure along the hose, from the inlet over the crest to
 * the outlet, between the air's and the pressure at which the water boils.
 */
export function PressureChart({ hose, drop, shown }: { hose: Hose; drop: number; shown: Shown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, width, height } = CHART;
  const word = (key: string) => t(`experiments.siphon.chart.${key}`);
  const air = airPa(hose.altitude_m);
  // The deepest the inlet lies adds 2 kPa to the air's pressure.
  const most = air * 1.05 + 2500;
  const long = lengthM(hose);
  const x = (m: number) => left + (m / long) * (right - left);
  const y = (pa: number) => base - (pa / most) * (base - top);
  const corners = shown === "empty" || shown === "back" ? [] : profile(hose, drop);
  const crest = x(riserM(hose));
  const kpa = (pa: number) => formatNumber(pa / 1000, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.siphon.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g stroke="currentColor">
        <path d={`M${left},${top} V${base} H${right}`} fill="none" />
        <line x1={left} y1={y(air)} x2={right} y2={y(air)} strokeDasharray="3 4" />
        <line x1={crest} y1={base} x2={crest} y2={base + 5} />
      </g>
      <line x1={left} y1={y(VAPOUR_PA)} x2={right} y2={y(VAPOUR_PA)} stroke={hue(LIMIT_HUE)} strokeDasharray="6 4" />
      <polyline
        points={corners.map(([m, pa]) => `${x(m).toFixed(1)},${y(pa).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {word("axis_pressure")}
        </text>
        <text x={left - 5} y={y(air) + 4} textAnchor="end">
          {kpa(air)}
        </text>
        <text x={left - 5} y={base + 1} textAnchor="end">
          {kpa(0)}
        </text>
        <text x={left + 6} y={y(VAPOUR_PA) - 6}>
          {word("boils")}
        </text>
        <text x={left} y={base + 30}>
          {word("inlet")}
        </text>
        <text x={crest} y={base + 17} textAnchor="middle">
          {word("crest")}
        </text>
        <text x={right} y={base + 30} textAnchor="end">
          {word("outlet")}
        </text>
        {corners.length === 0 && (
          <text x={(left + right) / 2} y={(top + base) / 2 + 8} textAnchor="middle" fontSize={12}>
            {word("empty")}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The wall's drawing in its own units, and the height of the second air. */
const WALL = { width: 340, height: 214, crest: 58, up: 100, down: 240, level: 116, outlet: 150 } as const;
const THIN_AIR_M = 9000;

/**
 * A thought: the full hose closed by a wall at its crest. The water presses on
 * it from both sides, less from the longer leg's; below, the two pressures and
 * their difference in the air at the sea and in thin air.
 */
export function WallView({ hose }: { hose: Hose }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, crest, up, down, level, outlet } = WALL;
  const middle = (up + down) / 2;
  const word = (key: string, o?: Record<string, string>) => t(`experiments.siphon.wall.${key}`, o);
  const kpa = (pa: number) => formatNumber(pa / 1000, 2, locale);
  const rows = [0, THIN_AIR_M].map((altitude_m) => {
    const { wall_tank_pa: tank, wall_outlet_pa: out } = figures({ ...hose, altitude_m }, 0);
    return { altitude_m, tank: kpa(tank), out: kpa(out), rest: kpa(tank - out) };
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.siphon.view_wall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="siphon-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <rect x={34} y={level} width={88} height={36} fill={hue(WATER_HUE)} fillOpacity={0.35} />
      <path d={`M34,${level - 12} V${level + 36} H122 V${level - 12}`} fill="none" stroke="currentColor" />
      <path
        d={`M${up},${level + 28} V${crest} H${down} V${outlet}`}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={16}
        strokeLinejoin="round"
      />
      <line x1={middle} y1={crest - 13} x2={middle} y2={crest + 13} stroke="currentColor" strokeWidth={5} />
      <g stroke="currentColor" strokeWidth={3}>
        <line x1={middle - 46} y1={crest - 20} x2={middle - 8} y2={crest - 20} markerEnd="url(#siphon-head)" />
        <line x1={middle + 38} y1={crest - 20} x2={middle + 8} y2={crest - 20} markerEnd="url(#siphon-head)" />
      </g>
      <g fontSize={12} className="fill-current">
        <text x={middle - 52} y={crest - 16} textAnchor="end">
          {word("tank")}
        </text>
        <text x={middle + 46} y={crest - 16}>
          {word("outlet")}
        </text>
        {rows.map(({ altitude_m, tank, out, rest }, k) => (
          <text key={altitude_m} x={width / 2} y={184 + 18 * k} textAnchor="middle">
            {word(k === 0 ? "sea" : "thin", { tank, out, rest })}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** One cup: how high the water stands in it, whether it runs, and its words. */
const CUPS = [
  { key: "holds", water: 62, runs: false },
  { key: "starts", water: 38, runs: true },
  { key: "drains", water: 88, runs: true },
] as const;

/** The cup of Pythagoras three times: filled below its hidden crest, above it, and nearly run empty. */
export function CupView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  return (
    <svg
      viewBox="0 0 360 156"
      role="img"
      aria-label={t("experiments.siphon.view_cup")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {CUPS.map((cup, k) => (
        <g key={cup.key} transform={`translate(${60 + 120 * k},0)`}>
          <rect x={-40} y={cup.water} width={80} height={100 - cup.water} fill={water} fillOpacity={0.35} />
          <path d="M-41,26 V101 H41 V26" fill="none" stroke="currentColor" strokeWidth={3} />
          {/* The hidden pipe: its mouth over the cup's bottom, its crest at 48, its other leg through the bottom. */}
          <path d="M-9,94 V48 H9 V122" fill="none" stroke="currentColor" strokeWidth={11} strokeLinejoin="round" />
          <path
            d="M-9,94 V48 H9 V122"
            fill="none"
            stroke="var(--bg-surface-2)"
            strokeWidth={8}
            strokeLinejoin="round"
          />
          {cup.runs ? (
            <>
              <path d="M-9,94 V48 H9 V122" fill="none" stroke={water} strokeWidth={6} strokeLinejoin="round" />
              <line x1={9} y1={122} x2={9} y2={134} stroke={water} strokeWidth={4} />
            </>
          ) : (
            <line x1={-9} y1={94} x2={-9} y2={cup.water} stroke={water} strokeWidth={6} />
          )}
          <text x={0} y={150} textAnchor="middle" fontSize={12} className="fill-current">
            {t(`experiments.siphon.cup.${cup.key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
