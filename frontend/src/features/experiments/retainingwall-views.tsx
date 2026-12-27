/**
 * The drawings of the page of the wall against the slope: `SceneView` (the wall cut through, the soil and the water behind it, what
 * they push with), `FactorChart` (how surely the wall holds against the water behind it) and `PushChart` (the push without water, with
 * soil that only grew heavier, and with the water in it); and how a factor is written (`factorText`).
 *
 * Apart from `retainingwall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `retainingwall-sections.tsx` the text. Every number drawn is the port's (`simulate/retainingwall.ts`); how the wall moves once it
 * gives way is not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CREST_M,
  HOLES_M,
  moment,
  SOAK,
  WATER_KN_M3,
  type Moment,
  type Setup,
  type WallFigures,
} from "./simulate/retainingwall";
import { STAGE, VIEW_FRAME } from "./stage";

/** Soil, wall, water, and the grains' push: the same in both themes. */
const SOIL = "rgb(168 134 98)";
const WALL = "rgb(128 132 140)";
const WATER = "rgb(58 134 202)";
const PUSH = "rgb(222 98 48)";

/** How the wall gives way. */
export type Failure = "slide" | "tip";

/** The page's words and the language numbers are written in. */
export function useWallWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.retainingwall.${key}`, values);
  return { say, locale };
}

/** Hold over push with two digits; just short of one it reads 0.99, never 1.00. */
export const factorText = (factor: number, locale: string) =>
  formatNumber(factor < 1 ? Math.min(factor, 0.99) : factor, 2, locale);

type Point = readonly [number, number];
const points = (list: readonly Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Where the wall's back and the ground lie, and the most room for the wall, units. */
const BACK = 190;
const GROUND = 280;
const ROOM = { high: 176, wide: 150, perM: 80 } as const;
/** The widest the pressure is drawn, units. */
const PRESSED = 130;
/** How far the wall has slid, units, and tipped, degrees, once it has given way: for the eye alone. */
const SLID = 16;
const TIPPED_DEG = 14;

/** The drawing's scale, units a metre: the whole wall must fit. */
const scaleOf = (setup: Setup) => Math.min(ROOM.perM, ROOM.high / setup.height_m, ROOM.wide / setup.foot_m);

/** Moves a point of the wall as far as it has given way: along the ground, or round its front edge. */
function mover(toe: number, failure: Failure | null, slip: number) {
  if (failure !== "tip") return ([x, y]: Point): Point => [x + slip * SLID, y];
  const turn = (slip * TIPPED_DEG * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return ([x, y]: Point): Point => {
    const [dx, dy] = [x - toe, y - GROUND];
    return [toe + dx * cos - dy * sin, GROUND + dx * sin + dy * cos];
  };
}

/** The pressure of the grains and of the water on the back at a depth, kPa. */
function pressures(setup: Setup, share: number, level: number, depth: number): Point {
  const under = Math.max(0, depth - (setup.height_m - level));
  return [share * WATER_KN_M3 * (setup.density * depth - (1 - SOAK) * under), WATER_KN_M3 * under];
}

/** What presses on the wall's back, the deeper the more: the grains next to the wall, the water beyond them. */
function Pressure({ setup, share, level, perM }: { setup: Setup; share: number; level: number; perM: number }) {
  const height = setup.height_m;
  const [grains, water] = pressures(setup, share, height, height);
  const widest = Math.max(grains + water, share * setup.density * WATER_KN_M3 * height);
  const wide = (kpa: number) => (kpa / widest) * PRESSED;
  const depths = [0, height - level, height];
  const rows = depths.map((depth) => ({
    y: GROUND - (height - depth) * perM,
    p: pressures(setup, share, level, depth),
  }));
  const inner = rows.map(({ y, p }): Point => [BACK - wide(p[0]), y]);
  const outer = rows.map(({ y, p }): Point => [BACK - wide(p[0] + p[1]), y]);
  const arrows = [0.35, 0.6, 0.85].map((part) => {
    const [soil, wet] = pressures(setup, share, level, part * height);
    return { y: GROUND - (1 - part) * height * perM, from: BACK - wide(soil + wet) };
  });
  return (
    <g data-testid="pressure">
      <polygon points={points([[BACK, GROUND - height * perM], ...inner, [BACK, GROUND]])} fill={PUSH} />
      {level > 0 && <polygon points={points([...outer, ...[...inner].reverse()])} fill={WATER} stroke="white" />}
      <g stroke="white" strokeWidth={1.5} fill="none">
        {arrows.map(({ y, from }) => (
          <path key={y} d={`M${from} ${y}H${BACK - 2}M${BACK - 7} ${y - 4}L${BACK - 2} ${y}L${BACK - 7} ${y + 4}`} />
        ))}
      </g>
    </g>
  );
}

/** Rain above the soil. */
function Rain() {
  return (
    <g stroke={WATER} strokeWidth={1.6} strokeLinecap="round" data-testid="rain">
      {Array.from({ length: 16 }, (_, i) => {
        const x = 8 + i * 11.4;
        const y = 72 + ((i * 7) % 17);
        return <line key={x} x1={x} y1={y} x2={x} y2={y + 9} />;
      })}
    </g>
  );
}

/** What pushes and what friction at the foot can hold, as bars to one scale. */
function Bars({ now }: { now: Moment }) {
  const { say, locale } = useWallWords();
  const push = now.soil_kn + now.water_kn;
  const hold = now.slide * push;
  const start = 186;
  const scale = 206 / Math.max(push, hold);
  const row = (key: "push" | "hold", kn: number, y: number) => (
    <text x={8} y={y} fontSize={12} fontWeight={600} className="fill-current">
      {say(`scene.${key}`, { kn: formatNumber(kn, 1, locale) })}
    </text>
  );
  return (
    <g>
      {row("push", push, 21)}
      <rect x={start} y={10} width={now.soil_kn * scale} height={14} fill={PUSH} />
      <rect x={start + now.soil_kn * scale} y={10} width={now.water_kn * scale} height={14} fill={WATER} />
      {row("hold", hold, 43)}
      <rect x={start} y={32} width={hold * scale} height={14} fill={WALL} />
      <text x={8} y={64} fontSize={12} className="fill-current">
        {say("scene.tip", { factor: factorText(now.tip, locale) })}
      </text>
    </g>
  );
}

interface SceneProps {
  setup: Setup;
  now: Moment;
  share: number;
  /** Whether the wall has holes, and whether water runs out of them. */
  holes: boolean;
  flows: boolean;
  raining: boolean;
  /** How the wall gives way, none while it holds, and how much of that lies behind it, naught to one. */
  failure: Failure | null;
  slip: number;
}

/** The wall itself, with its holes and what runs out of them. */
function Wall({ setup, perM, move, holes, flows }: SceneProps & { perM: number; move: (at: Point) => Point }) {
  const toe = BACK + setup.foot_m * perM;
  const top = GROUND - setup.height_m * perM;
  const face = toe - ((setup.foot_m - CREST_M) * perM * HOLES_M) / setup.height_m;
  const y = GROUND - HOLES_M * perM;
  const corners: Point[] = [
    [BACK, GROUND],
    [BACK, top],
    [BACK + CREST_M * perM, top],
    [toe, GROUND],
  ];
  const [from, to] = [move([BACK, y]), move([face, y])];
  return (
    <g>
      <polygon data-testid="wall" points={points(corners.map(move))} fill={WALL} stroke="currentColor" />
      {holes && <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="white" strokeWidth={4} />}
      {flows && (
        <path
          data-testid="outflow"
          d={`M${from[0]} ${from[1]}L${to[0]} ${to[1]}q12 0 16 ${GROUND - to[1]}`}
          stroke={WATER}
          strokeWidth={2.5}
          fill="none"
        />
      )}
    </g>
  );
}

/** The wall cut through, the slope's soil on its left. */
export function SceneView(props: SceneProps) {
  const { setup, now, share, raining, failure, slip } = props;
  const { say, locale } = useWallWords();
  const perM = scaleOf(setup);
  const toe = BACK + setup.foot_m * perM;
  const top = GROUND - setup.height_m * perM;
  const move = mover(toe, failure, slip);
  const gone = slip > 0;
  // Once the wall gives way the soil follows it, and its surface sinks behind the wall.
  const edge: Point[] = gone ? [[BACK - 60, top], move([BACK, top + 0.2 * (GROUND - top)])] : [[BACK, top]];
  const wet = GROUND - now.level_m * perM;
  return (
    <svg viewBox="0 0 400 322" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <Bars now={now} />
      {raining && <Rain />}
      <polygon points={points([[0, top], ...edge, move([BACK, GROUND]), [BACK, GROUND], [0, GROUND]])} fill={SOIL} />
      {now.level_m > 0 && !gone && (
        <g data-testid="water">
          <rect x={0} y={wet} width={BACK} height={GROUND - wet} fill={WATER} opacity={0.45} />
          <line x1={0} y1={wet} x2={BACK} y2={wet} stroke={WATER} strokeWidth={2} />
        </g>
      )}
      <rect x={0} y={GROUND} width={400} height={16} fill={SOIL} />
      {now.level_m > 0 && !gone && (
        <polygon
          data-testid="lift"
          points={points([
            [BACK, GROUND],
            [toe, GROUND],
            [BACK, GROUND + (14 * now.level_m) / setup.height_m],
          ])}
          fill={WATER}
        />
      )}
      {!gone && <Pressure setup={setup} share={share} level={now.level_m} perM={perM} />}
      <Wall {...props} perM={perM} move={move} />
      <text x={392} y={84} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current">
        {say("scene.level", { level: formatNumber(now.level_m, 2, locale) })}
      </text>
      <path d={`M${392 - perM} 304v8M${392 - perM} 308H392M392 304v8`} stroke="currentColor" fill="none" />
      <text x={386 - perM} y={312} fontSize={12} textAnchor="end" className="fill-current">
        {say("scene.metre")}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units, and the most it shows of hold over push. */
const CHART = { width: 330, height: 232, left: 42, right: 312, top: 74, base: 190 } as const;
const TOP = 3;
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const up = (factor: number) => CHART.base - (factor / TOP) * (CHART.base - CHART.top);

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 12 + 15 * row;
  return (
    <g>
      <line x1={10} y1={y} x2={30} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={36} y={y + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Both axes with their figures, and the line at one, below which the wall gives way. */
function Axes({ height }: { height: number }) {
  const { say, locale } = useWallWords();
  return (
    <g className="fill-current" fontSize={11}>
      <text x={8} y={62}>
        {say("chart.up")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={up(1)} x2={CHART.right} y2={up(1)} stroke={PUSH} strokeDasharray="2 3" />
      {[0, 1, 2, 3].map((value) => (
        <text key={value} x={CHART.left - 5} y={up(value) + 4} textAnchor="end">
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={across(share)} y={CHART.base + 15} textAnchor="middle">
          {formatNumber(share * height, 2, locale)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 33} textAnchor="middle">
        {say("chart.water")}
      </text>
    </g>
  );
}

const SAMPLES = 90;

/** How surely the wall neither slides nor tips, the more water stands behind it; the dot is now, on the lower line. */
export function FactorChart({ setup, now }: { setup: Setup; now: Moment }) {
  const { say } = useWallWords();
  const hue = useChartHue();
  const run = Array.from({ length: SAMPLES + 1 }, (_, i) => moment(setup, (setup.height_m * i) / SAMPLES));
  const line = (key: Failure) =>
    points(run.filter((m) => m[key] <= TOP).map((m): Point => [across(m.level_m / setup.height_m), up(m[key])]));
  const least = Math.min(now.slide, now.tip);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_factor")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("chart.slide")} colour={hue(0)} />
      <Key row={1} name={say("chart.tip")} colour={hue(1)} dash="6 3" />
      <Key row={2} name={say("chart.even")} colour={PUSH} dash="2 3" />
      <Axes height={setup.height_m} />
      <polyline points={line("slide")} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <polyline points={line("tip")} fill="none" stroke={hue(1)} strokeWidth={2.5} strokeDasharray="6 3" />
      {least <= TOP && (
        <circle
          cx={across(now.level_m / setup.height_m)}
          cy={up(least)}
          r={4.5}
          fill={hue(now.slide <= now.tip ? 0 : 1)}
          stroke="currentColor"
        />
      )}
    </svg>
  );
}

/** The push on the wall three times: no water, soil that only grew heavier, and water to the top. */
export function PushChart({ setup, f }: { setup: Setup; f: WallFigures }) {
  const { say, locale } = useWallWords();
  const full = moment(setup, setup.height_m);
  const heavier = f.heavier * f.dry_kn;
  const scale = 310 / Math.max(f.full_kn, heavier);
  const rows = [
    { key: "drained", soil: f.dry_kn, water: 0 },
    { key: "heavier", soil: heavier, water: 0 },
    { key: "soaked", soil: full.soil_kn, water: full.water_kn },
  ];
  return (
    <svg viewBox="0 0 330 168" role="img" aria-label={say("view_push")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      {rows.map(({ key, soil, water }, i) => (
        <g key={key}>
          <text x={10} y={18 + 44 * i} fontSize={12} className="fill-current">
            {say(`chart.${key}`, { kn: formatNumber(soil + water, 1, locale) })}
          </text>
          <rect x={10} y={24 + 44 * i} width={soil * scale} height={16} fill={PUSH} />
          <rect x={10 + soil * scale} y={24 + 44 * i} width={water * scale} height={16} fill={WATER} />
        </g>
      ))}
      <rect x={10} y={146} width={11} height={11} fill={PUSH} />
      <text x={26} y={156} fontSize={12} className="fill-current">
        {say("chart.by_soil")}
      </text>
      <rect x={170} y={146} width={11} height={11} fill={WATER} />
      <text x={186} y={156} fontSize={12} className="fill-current">
        {say("chart.by_water")}
      </text>
    </svg>
  );
}
