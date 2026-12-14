/**
 * The drawings of the warm front's page: `FrontView`, the tank from the side,
 * and the helpers that write a length or a time at the scale shown.
 *
 * Apart from `front-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `front-sections.tsx` the
 * text below it, and this file the drawings.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LENGTH_DEPTHS, cloudBaseM, coldC, frontM, type Front } from "./simulate/front";
import { STAGE, VIEW_FRAME } from "./stage";

/** The fronts' and the air's hues, as the convection page's. */
export const WARM_HUE = 4;
export const COOL_HUE = 2;

/** The tank in the view's units: four depths long, its floor and its top. */
const VIEW = { width: 400, height: 150, left: 32, right: 392, top: 30, floor: 120 } as const;
const TANK_W = VIEW.right - VIEW.left;
const TANK_H = VIEW.floor - VIEW.top;
/** The head's length, in depths: drawn, not computed. */
const NOSE = 0.35;
/** Points along each head. */
const NOSE_STEPS = 16;
/** The cloud's puffs: their spacing and radius, in the view's units. */
const PUFF_GAP = 7;
const PUFF_R = 5;

/** A length as the scale shown reads it: centimetres in a tank, metres in the
 *  weather (a cloud base of 1003 m beside a lift of 1000 m, not two "1 km"),
 *  kilometres only from ten on. */
export function lengthText(m: number, locale: string): string {
  if (m === 0) return "0 m";
  if (m >= 10000) return `${formatNumber(m / 1000, 0, locale)} km`;
  if (m >= 1) return `${formatNumber(m, m >= 10 ? 0 : 1, locale)} m`;
  return `${formatNumber(m * 100, m >= 0.1 ? 0 : 1, locale)} cm`;
}

/** A time in seconds, or in minutes from one on. */
export function timeText(s: number, locale: string): string {
  return s < 60 ? `${formatNumber(s, 1, locale)} s` : `${formatNumber(s / 60, 1, locale)} min`;
}

/** The view's x of a place `x` metres from the gate, and its y of a height. */
function px(front: Front, x: number): number {
  return VIEW.left + ((x / (LENGTH_DEPTHS * front.depth_m)) * 2 + 1) * (TANK_W / 2);
}
function py(front: Front, z: number): number {
  return VIEW.floor - (z / front.depth_m) * TANK_H;
}

/** A quarter ellipse from naught to `depth`, the `k`th of its points. */
function quarter(depth: number, k: number): number {
  const s = k / NOSE_STEPS;
  return depth * Math.sqrt(Math.max(0, 1 - (1 - s) ** 2));
}

/** The top of the cold air, left wall to right wall, as points in metres:
 *  full depth behind the warm front, half between the fronts, naught ahead of
 *  the cold one, each head a quarter ellipse. */
function coldTop(front: Front, x: number): [number, number][] {
  const h = front.depth_m;
  const nose = Math.min(NOSE * h, x);
  const half = (LENGTH_DEPTHS * h) / 2;
  const warmHead = Array.from({ length: NOSE_STEPS + 1 }, (_, k): [number, number] => [
    -x + (k / NOSE_STEPS) * nose,
    h - quarter(h / 2, k),
  ]);
  const coldHead = Array.from({ length: NOSE_STEPS + 1 }, (_, k): [number, number] => [
    x - (k / NOSE_STEPS) * nose,
    quarter(h / 2, k),
  ]).reverse();
  if (x === 0)
    return [
      [-half, h],
      [0, h],
      [0, 0],
      [half, 0],
    ];
  return [[-half, h], ...warmHead, ...coldHead, [half, 0]];
}

/** The air from the ground: along the floor ahead of the cold front, up its
 *  head and back along the cold air's top to the warm front's head. */
function groundAir(front: Front, x: number): [number, number][] {
  const h = front.depth_m;
  const nose = Math.min(NOSE * h, x);
  const half = (LENGTH_DEPTHS * h) / 2;
  if (x === 0)
    return [
      [0, 0],
      [half, 0],
    ];
  const head = Array.from({ length: NOSE_STEPS + 1 }, (_, k): [number, number] => [
    x - (k / NOSE_STEPS) * nose,
    quarter(h / 2, k),
  ]);
  return [[half, 0], [x, 0], ...head, [-x + nose, h / 2]];
}

/** Puffs along the cloudy part of the air from the ground: where it lies at
 *  or above the cloud base. */
function puffs(front: Front, line: [number, number][], base: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const [x0, y0, x1, y1] = [px(front, ax), py(front, az), px(front, bx), py(front, bz)];
    const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / PUFF_GAP));
    for (let k = 0; k < steps; k++) {
      const s = k / steps;
      if (az + (bz - az) * s >= base) out.push([x0 + (x1 - x0) * s, y0 + (y1 - y0) * s - PUFF_R + 1]);
    }
  }
  return out;
}

const pathOf = (front: Front, points: [number, number][]) =>
  points.map(([x, z], k) => `${k ? "L" : "M"}${px(front, x).toFixed(1)} ${py(front, z).toFixed(1)}`).join(" ");

/** A height for the narrow scale at the left: kilometres from one on, since
 *  "2’000 m" does not fit beside the tank. */
function heightText(m: number, locale: string): string {
  if (m === 0) return "0";
  if (m >= 1000) return `${formatNumber(m / 1000, Number.isInteger(m / 1000) ? 0 : 1, locale)} km`;
  return lengthText(m, locale);
}

/** The height scale at the left: the floor, the cold air's top, the lid. */
function Heights({ front }: { front: Front }) {
  const locale = useLocale();
  return (
    <g fontSize={9} fill="currentColor" textAnchor="end">
      {[0, front.depth_m / 2, front.depth_m].map((z) => (
        <text key={z} x={VIEW.left - 3} y={py(front, z) + 3}>
          {heightText(z, locale)}
        </text>
      ))}
    </g>
  );
}

/** The cloud base, dashed, where it lies inside the tank. */
function BaseLine({ front, base }: { front: Front; base: number }) {
  const { t } = useTranslation();
  if (base > front.depth_m) return null;
  const y = py(front, base);
  return (
    <g>
      <line x1={VIEW.left} x2={VIEW.right} y1={y} y2={y} stroke="currentColor" strokeDasharray="5 4" opacity={0.8} />
      <text x={VIEW.right - 3} y={y - 3} fontSize={9} fill="currentColor" textAnchor="end">
        {t("experiments.front.play.base_label")}
      </text>
    </g>
  );
}

/**
 * The tank from the side `clock` seconds after the gate went up: the cold air
 * (left) under the warm, the gate, the air from the ground dotted, and puffs of
 * cloud where that air lies at or above its cloud base, dashed. Each front's
 * place is the port's; the heads' shape is drawn.
 */
export function FrontView({ front, clock }: { front: Front; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = frontM(front, clock);
  const base = cloudBaseM(front.warm_c, front.dew_c);
  const top = coldTop(front, x);
  const air = groundAir(front, x);
  const gate = px(front, 0);
  const shut = clock === 0;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.front.play.view", {
        time: timeText(clock, locale),
        distance: lengthText(x, locale),
        cold: formatNumber(coldC(front), 1, locale),
        warm: formatNumber(front.warm_c, 1, locale),
      })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <rect x={VIEW.left} y={VIEW.top} width={TANK_W} height={TANK_H} fill={hue(WARM_HUE)} fillOpacity={0.28} />
      <path d={`${pathOf(front, top)} L${VIEW.left} ${VIEW.floor} Z`} fill={hue(COOL_HUE)} fillOpacity={0.45} />
      <path d={pathOf(front, air)} fill="none" stroke="currentColor" strokeDasharray="1.5 3" strokeWidth={1.5} />
      {puffs(front, air, base).map(([cx, cy], k) => (
        <circle
          key={k}
          cx={cx}
          cy={cy}
          r={k % 2 ? PUFF_R - 1 : PUFF_R}
          fill="#ffffff"
          stroke="currentColor"
          strokeOpacity={0.35}
        />
      ))}
      <BaseLine front={front} base={base} />
      <rect
        x={VIEW.left}
        y={VIEW.top}
        width={TANK_W}
        height={TANK_H}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <rect
        x={gate - 2}
        y={shut ? VIEW.top - 4 : VIEW.top - 24}
        width={4}
        height={shut ? TANK_H + 4 : 20}
        rx={1}
        fill="currentColor"
      />
      <text x={gate + 6} y={VIEW.top - 12} fontSize={9} fill="currentColor">
        {t("experiments.front.play.gate")}
      </text>
      <Heights front={front} />
      <text x={VIEW.left + 6} y={VIEW.floor - 6} fontSize={11} fill="currentColor">
        {t("experiments.front.play.cold", { cold: formatNumber(coldC(front), 1, locale) })}
      </text>
      <text x={VIEW.right - 6} y={VIEW.top + 14} fontSize={11} fill="currentColor" textAnchor="end">
        {t("experiments.front.play.warm", { warm: formatNumber(front.warm_c, 1, locale) })}
      </text>
      <text x={VIEW.left + TANK_W / 2} y={VIEW.floor + 20} fontSize={10} fill="currentColor" textAnchor="middle">
        {t("experiments.front.play.length", { length: lengthText(LENGTH_DEPTHS * front.depth_m, locale) })}
      </text>
    </svg>
  );
}
