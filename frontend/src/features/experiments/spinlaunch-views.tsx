/**
 * The drawings of the sling into space: `SlingView`, `ArmChart`, `LengthView`.
 *
 * Apart from `spinlaunch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `spinlaunch-sections.tsx` the text below it. Every number drawn is the port's (`simulate/spinlaunch.ts`);
 * the turning in the chamber is slow motion, drawn by eye.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOUNDS,
  MATERIALS,
  SPACE_M,
  armLoads,
  evenLoads,
  figures,
  fly,
  limitMS,
  thickness,
  type Flight,
  type Material,
  type Sling,
  type SpinlaunchFigures,
} from "./simulate/spinlaunch";
import { STAGE, VIEW_FRAME } from "./stage";

const ARM_HUE = 1;
const AIR_HUE = 2;
const FREE_HUE = 4;
/** Each material's hue in the chart. */
const HUES: Readonly<Record<Material, number>> = { steel: 4, composite: 3, spectra: 2, carbon: 1 };
export const MATERIAL_KEYS = Object.keys(MATERIALS) as Material[];
/** From so many loads on the page writes "more than a million" for the arm's mass. */
export const MOST_LOADS = 1e6;

/** The play's clock, s: the arm speeds up, lets go, and the flight is shown in the rest of it, however long it lasts. */
export const SPIN_S = 4;
export const SHOW_S = 12;
/** The turns drawn before the release, and those after it, as the empty arm runs down. */
const TURNS = { before: 2.5, after: 5 };

/** The chamber in its own units: the axle, the wall, the arm's reach, and where on the load's way out the exit begins and
 *  ends. */
const ROOM = { x: 146, y: 152, wall: 112, arm: 92, exit: [60, 106] } as const;
/** The arm's half width at its tip, and how many times that it is drawn at most. */
const TIP = 2;
const WIDEST = 7;
/** The flight's frame, in the same picture. */
const SKY = { left: 322, right: 546, top: 62, base: 256 } as const;
const SCENE = { width: 560, height: 300 } as const;
/** So many points of a flight are drawn. */
const POINTS = 160;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** How far the arm still has to turn before the release (after it: has turned since), in turns. */
function turnsLeft(clock: number): number {
  if (clock <= SPIN_S) return TURNS.before * (1 - (clock / SPIN_S) ** 2);
  const x = (clock - SPIN_S) / (SHOW_S - SPIN_S);
  return -TURNS.after * (2 * x - x * x);
}

/** The arm along the x axis, both halves, as wide everywhere as its section asks for. */
function armOutline(u: number): string {
  const shares = Array.from({ length: 21 }, (_, k) => k / 10 - 1);
  const half = (share: number) => TIP * Math.min(WIDEST, thickness(Math.abs(share), u));
  const above = shares.map((s) => `${(s * ROOM.arm).toFixed(1)},${(-half(s)).toFixed(2)}`);
  const below = [...shares].reverse().map((s) => `${(s * ROOM.arm).toFixed(1)},${half(s).toFixed(2)}`);
  return [...above, ...below].join(" ");
}

/** The chamber from the side: the arm, the load and its counterweight, and the exit the load flies out of. */
function Chamber({ sling, shown, clock }: { sling: Sling; shown: SpinlaunchFigures; clock: number }) {
  const hue = useChartHue();
  const up = radians(sling.angle_deg);
  const [dx, dy] = [Math.cos(up), -Math.sin(up)];
  // Turning clockwise, the load leaves a quarter turn before the way it flies off.
  const gate = { x: ROOM.x - Math.sin(up) * ROOM.arm, y: ROOM.y - Math.cos(up) * ROOM.arm };
  const turned = -sling.angle_deg - 90 - 360 * turnsLeft(clock);
  const out = Math.max(0, clock - SPIN_S) * 220;
  const side = (off: number) => {
    const [x, y] = [gate.x + dy * off, gate.y - dx * off];
    return `M${x + dx * ROOM.exit[0]},${y + dy * ROOM.exit[0]} L${x + dx * ROOM.exit[1]},${y + dy * ROOM.exit[1]}`;
  };
  const load = (
    <path d="M9,0 L-7,-4.5 L-7,4.5 Z" className="fill-current" stroke="var(--bg-surface-2)" strokeWidth={0.8} />
  );
  return (
    <g>
      <circle cx={ROOM.x} cy={ROOM.y} r={ROOM.wall} fill="none" stroke="currentColor" strokeWidth={3} />
      {/* The gap in the wall, then the exit's two sides. */}
      <path d={side(0)} fill="none" stroke="var(--bg-surface-2)" strokeWidth={14} />
      <path d={`${side(8)} ${side(-8)}`} fill="none" stroke="currentColor" strokeWidth={2} />
      <g transform={`translate(${ROOM.x},${ROOM.y}) rotate(${turned.toFixed(2)})`}>
        <polygon points={armOutline(shown.share)} fill={hue(ARM_HUE)} />
        {clock <= SPIN_S && (
          <>
            <circle cx={-ROOM.arm} cy={0} r={6} className="fill-current" />
            <g transform={`translate(${ROOM.arm},0) rotate(90)`}>{load}</g>
          </>
        )}
      </g>
      <circle cx={ROOM.x} cy={ROOM.y} r={5} className="fill-current" />
      {clock > SPIN_S && out <= ROOM.exit[1] && (
        <g transform={`translate(${gate.x + dx * out},${gate.y + dy * out}) rotate(${-sling.angle_deg})`}>{load}</g>
      )}
    </g>
  );
}

/** The place of a flight `seconds` after the release: how far, how high, m. */
function placeAt(flight: Flight, seconds: number): [number, number] {
  const last = flight.time_s.length - 1;
  const after = flight.time_s.findIndex((t) => t >= seconds);
  if (after < 0) return [flight.along_m[last], 0];
  if (after === 0) return [0, 0];
  const part = (seconds - flight.time_s[after - 1]) / (flight.time_s[after] - flight.time_s[after - 1]);
  const between = (values: number[]) => values[after - 1] + part * (values[after] - values[after - 1]);
  return [between(flight.along_m), between(flight.height_m)];
}

/** The two ways, with the air and without, the edge of space, and the load where it is now. */
function Sky({
  flight,
  free,
  shown,
  clock,
}: {
  flight: Flight;
  free: Flight;
  shown: SpinlaunchFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.spinlaunch.scene.${key}`);
  const kilometres = (m: number, digits = 0) => `${formatNumber(m / 1000, digits, locale)} km`;
  const most = Math.max(free.top_m, 1.1 * SPACE_M);
  const wide = Math.max(free.along_m[free.along_m.length - 1], 20_000);
  const x = (m: number) => SKY.left + (m / wide) * (SKY.right - SKY.left);
  const y = (m: number) => SKY.base - (m / most) * (SKY.base - SKY.top);
  const way = ({ along_m, height_m }: Flight) =>
    Array.from({ length: POINTS + 1 }, (_, k) => Math.round((k * (along_m.length - 1)) / POINTS))
      .map((k) => `${x(along_m[k]).toFixed(1)},${y(height_m[k]).toFixed(1)}`)
      .join(" ");
  const [along, height] = placeAt(flight, (Math.max(0, clock - SPIN_S) / (SHOW_S - SPIN_S)) * shown.lasts_s);
  return (
    <g>
      <path d={`M${SKY.left},${SKY.top - 6} V${SKY.base} H${SKY.right}`} fill="none" stroke="currentColor" />
      <line x1={SKY.left} y1={y(SPACE_M)} x2={SKY.right} y2={y(SPACE_M)} stroke="currentColor" strokeDasharray="5 4" />
      <polyline points={way(free)} fill="none" stroke={hue(FREE_HUE)} strokeWidth={1.5} />
      <polyline points={way(flight)} fill="none" stroke={hue(AIR_HUE)} strokeWidth={3} />
      {clock > SPIN_S && <circle cx={x(along)} cy={y(height)} r={6} className="fill-current" />}
      <g fontSize={16} className="fill-current">
        <line x1={SKY.left} y1={15} x2={SKY.left + 18} y2={15} stroke={hue(AIR_HUE)} strokeWidth={3} />
        <text x={SKY.left + 24} y={20}>{`${s("air")} ${kilometres(shown.top_m, 1)}`}</text>
        <line x1={SKY.left} y1={35} x2={SKY.left + 18} y2={35} stroke={hue(FREE_HUE)} strokeWidth={1.5} />
        <text x={SKY.left + 24} y={40}>{`${s("free")} ${kilometres(free.top_m, 1)}`}</text>
        <text x={SKY.left - 5} y={y(SPACE_M) + 5} textAnchor="end">
          {kilometres(SPACE_M)}
        </text>
        <text x={SKY.right} y={SKY.base + 20} textAnchor="end">
          {`${s("along")} ${kilometres(shown.along_m)}`}
        </text>
      </g>
    </g>
  );
}

/**
 * The sling on the left, from the side: the arm turns faster and faster and lets the load go through the exit; on the
 * right the way it then flies, how high over how far, with the air and without.
 */
export function SlingView({
  sling,
  flight,
  free,
  shown,
  clock,
}: {
  sling: Sling;
  flight: Flight;
  free: Flight;
  shown: SpinlaunchFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spinlaunch.view_sling")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chamber sling={sling} shown={shown} clock={clock} />
      <text x={ROOM.x} y={288} fontSize={16} textAnchor="middle" className="fill-current">
        {`${n(sling.arm_m, 0)} m · ${n(shown.turns_s, 1)}/s · ${n(shown.load_g, 0)} g`}
      </text>
      <Sky flight={flight} free={free} shown={shown} clock={clock} />
    </svg>
  );
}

/** The arm's chart in its own units: the tip's speed across, the arm's mass in loads up, a hundredfold a line. */
const CHART = { width: 360, height: 262, left: 62, right: 346, top: 30, base: 188, low: -2, high: 6 } as const;
const SPEEDS = Array.from({ length: 61 }, (_, k) => k * 100).filter((v) => v > 0);

/** How heavy the arm must be, in loads, by the tip's speed, for the four materials at the safety factor that is set. */
export function ArmChart({ sling, shown }: { sling: Sling; shown: SpinlaunchFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.spinlaunch.chart.${key}`);
  const { material, safety } = sling;
  const fastest = BOUNDS.speed_m_s[1];
  const x = (v: number) => CHART.left + (v / fastest) * (CHART.right - CHART.left);
  const y = (loads: number) => {
    const at = Math.min(CHART.high, Math.max(CHART.low, Math.log10(loads)));
    return CHART.base - ((at - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  };
  const curves = useMemo(() => {
    const line = (loadsAt: (u: number) => number | null, of: Material) =>
      SPEEDS.map((v) => ({ v, loads: loadsAt(v / limitMS(of, safety)) })).filter(
        (point): point is { v: number; loads: number } =>
          point.loads !== null && point.loads >= 10 ** CHART.low && point.loads <= 10 ** CHART.high,
      );
    return {
      even: line(evenLoads, material),
      tapered: MATERIAL_KEYS.map((key) => ({ key, line: line(armLoads, key) })),
    };
  }, [material, safety]);
  const points = (line: { v: number; loads: number }[]) =>
    line.map(({ v, loads }) => `${x(v).toFixed(1)},${y(loads).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spinlaunch.view_arm")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("mass")}
        </text>
        {[-2, 0, 2, 4, 6].map((power) => (
          <g key={power}>
            <line
              x1={CHART.left}
              y1={y(10 ** power)}
              x2={CHART.right}
              y2={y(10 ** power)}
              stroke="currentColor"
              strokeOpacity={0.25}
            />
            <text x={CHART.left - 5} y={y(10 ** power) + 3} textAnchor="end">
              {formatNumber(10 ** power, power < 0 ? 2 : 0, locale)}
            </text>
          </g>
        ))}
        {[0, 2, 4, 6].map((v) => (
          <text key={v} x={x(v * 1000)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 28} textAnchor="end">
          {c("speed")}
        </text>
        {MATERIAL_KEYS.map((key, k) => {
          const [left, top] = [CHART.left + (k % 2) * 150, CHART.base + 46 + Math.floor(k / 2) * 16];
          return (
            <g key={key}>
              <line x1={left - 22} y1={top - 3} x2={left - 6} y2={top - 3} stroke={hue(HUES[key])} strokeWidth={3} />
              <text x={left} y={top} fontWeight={key === material ? 700 : undefined}>
                {t(`experiments.spinlaunch.play.materials.${key}`)}
              </text>
            </g>
          );
        })}
      </g>
      <path d={`M${CHART.left},${CHART.top - 4} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {curves.tapered.map(({ key, line }) => (
        <polyline
          key={key}
          points={points(line)}
          fill="none"
          stroke={hue(HUES[key])}
          strokeWidth={key === material ? 3 : 1.5}
        />
      ))}
      <polyline
        points={points(curves.even)}
        fill="none"
        stroke={hue(HUES[material])}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <circle cx={x(sling.speed_m_s)} cy={y(shown.arm_loads)} r={5} className="fill-current" />
    </svg>
  );
}

/** The two arms side by side, in their own units: their middles, and how long a metre of arm is drawn. */
const PAIR = { width: 360, height: 214, y: 78, perM: 0.74, x: [88, 252] } as const;

/** The page's arm and one twice as long, at the same speed: half the turns, half the weight, the same mass of arm. */
export function LengthView({ start }: { start: Sling }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const pair = useMemo(() => {
    const [flight, free] = [fly(start, true), fly(start, false)];
    return [start, { ...start, arm_m: 2 * start.arm_m }].map((sling) => ({
      sling,
      shown: figures(sling, flight, free),
    }));
  }, [start]);
  return (
    <svg
      viewBox={`0 0 ${PAIR.width} ${PAIR.height}`}
      role="img"
      aria-label={t("experiments.spinlaunch.view_length")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {pair.map(({ sling, shown }, k) => {
        const reach = sling.arm_m * PAIR.perM;
        const outline = Array.from({ length: 11 }, (_, i) => i / 10);
        const half = (share: number) => TIP * thickness(share, shown.share);
        const points = [
          ...outline.map((s) => `${PAIR.x[k] + s * reach},${PAIR.y - half(s)}`),
          ...[...outline].reverse().map((s) => `${PAIR.x[k] + s * reach},${PAIR.y + half(s)}`),
        ];
        return (
          <g key={sling.arm_m}>
            <circle cx={PAIR.x[k]} cy={PAIR.y} r={reach} fill="none" stroke="currentColor" strokeDasharray="3 3" />
            <polygon points={points.join(" ")} fill={hue(ARM_HUE)} />
            <circle cx={PAIR.x[k] + reach} cy={PAIR.y} r={5} className="fill-current" />
            <g fontSize={11} textAnchor="middle" className="fill-current">
              <text x={PAIR.x[k]} y={164} fontWeight={700}>{`${n(sling.arm_m, 0)} m`}</text>
              <text x={PAIR.x[k]} y={181}>{`${n(shown.turns_s, 1)}/s · ${n(shown.load_g, 0)} g`}</text>
              <text x={PAIR.x[k]} y={198}>
                {t("experiments.spinlaunch.trick.loads", { loads: n(shown.arm_loads, 1) })}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
