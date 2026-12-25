/**
 * The drawings of the boat lift: `SceneView`, `PowerChart`, `TrickView`.
 *
 * Apart from `boatlift-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `boatlift-sections.tsx` the text below it, and this file the drawings. Every mass and level is
 * the port's (`simulate/boatlift.ts`). The wheel is a sketch of ours, the same for every width and rise; the two
 * troughs beside it are drawn with their water at 60 units a metre.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DEPTH_M,
  DRIVE_KW,
  EMPTY_T,
  HALF_TURN_S,
  powerKw,
  type Lift,
  type LiftFigures,
  type Trough,
} from "./simulate/boatlift";
import { STAGE, VIEW_FRAME } from "./stage";

const BOAT_HUE = 1;
const WATER_HUE = 2;
const SINKING_HUE = 3;
const RISING_HUE = 4;
/** Troughs this close, t, stand as equal: under the last digit shown. */
export const EQUAL_T = 0.05;

const useWords = () => {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.boatlift.${key}`, o);
};

/** The scene in its own units: the wheel on the left, its rise beside it, the two troughs on the right. */
const SCENE = { width: 580, height: 300 } as const;
const WHEEL = { x: 142, y: 150, arm: 90, ring: 32, half: 24, floor: 11, rim: 9 } as const;
const RISE_X = 288;
/** A trough beside the wheel: its floor's height, half its width, how high its walls stand, units a metre. */
const TANK = { rising: 380, sinking: 512, floor: 236, half: 57, wall: 128, perM: 60 } as const;
const HULL = { half: 34, high: 54, cabin: 18 } as const;

/** One of the wheel's two troughs, level however the wheel stands, its boat in it. */
function Gondola({ x, y, boat, hue }: { x: number; y: number; boat: boolean; hue: string }) {
  const color = useChartHue();
  const { ring, half, floor, rim } = WHEEL;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r={ring} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={5} />
      {boat && <path d="M-11,-6 H11 L8,6 H-8 Z M-6,-6 V-14 H6 V-6 Z" fill={color(BOAT_HUE)} />}
      <rect x={-half} y={0} width={2 * half} height={floor} fill={color(WATER_HUE)} fillOpacity={0.55} />
      <path d={`M${-half},${-rim} V${floor} H${half} V${-rim}`} fill="none" stroke={hue} strokeWidth={4} />
    </g>
  );
}

/** The wheel seen along its axle, that share of its half-turn on: the rising trough goes up on the right. */
function Wheel({ lift, share }: { lift: Lift; share: number }) {
  const color = useChartHue();
  const locale = useLocale();
  const { x, y, arm } = WHEEL;
  const [dx, dy] = [arm * Math.sin(Math.PI * share), arm * Math.cos(Math.PI * share)];
  return (
    <g>
      <path d={`M${x - 26},286 L${x},${y} L${x + 26},286 Z`} fill="currentColor" fillOpacity={0.2} />
      <line x1={x - dx} y1={y - dy} x2={x + dx} y2={y + dy} stroke="currentColor" strokeWidth={14} />
      <Gondola x={x + dx} y={y + dy} boat={lift.rising_t > 0} hue={color(RISING_HUE)} />
      <Gondola x={x - dx} y={y - dy} boat={lift.sinking_t > 0} hue={color(SINKING_HUE)} />
      <circle cx={x} cy={y} r={13} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={4} />
      <path
        d={`M${RISE_X - 6},${y - arm} H${RISE_X + 6} M${RISE_X},${y - arm} V${y + arm} M${RISE_X - 6},${y + arm} H${RISE_X + 6}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <text x={RISE_X} y={y + arm + 18} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(lift.height_m, 1, locale)} m`}
      </text>
    </g>
  );
}

/** A trough from its end, larger: its boat, its water and what they weigh with the steel. */
function Tank({ x, name, trough, hue }: { x: number; name: string; trough: Trough; hue: string }) {
  const w = useWords();
  const locale = useLocale();
  const color = useChartHue();
  const { floor, half, wall, perM } = TANK;
  const surface = floor - trough.level_m * perM;
  const keel = surface + trough.draught_m * perM;
  const tonnes = (mass: number, digits: number) => `${formatNumber(mass, digits, locale)} t`;
  const deck = keel - HULL.high;
  return (
    <g>
      <text x={x} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {name}
      </text>
      <rect
        x={x - half}
        y={surface}
        width={2 * half}
        height={floor - surface}
        fill={color(WATER_HUE)}
        fillOpacity={0.45}
      />
      {trough.boat_t > 0 && (
        <g fill={color(BOAT_HUE)} stroke="currentColor">
          <path d={`M${x - 20},${deck} V${deck - HULL.cabin} H${x + 20} V${deck} Z`} fillOpacity={0.6} />
          <path
            d={`M${x - HULL.half},${deck} H${x + HULL.half} L${x + HULL.half - 5},${keel} H${x - HULL.half + 5} Z`}
          />
        </g>
      )}
      <path
        d={`M${x - half},${floor - wall} V${floor} H${x + half} V${floor - wall}`}
        fill="none"
        stroke={hue}
        strokeWidth={5}
      />
      <g textAnchor="middle" className="fill-current">
        <text x={x} y={257} fontSize={15} fontWeight={600}>
          {tonnes(trough.load_t, 1)}
        </text>
        <text x={x} y={275} fontSize={12}>
          {`${w("scene.water")} ${tonnes(trough.water_t, 1)}`}
        </text>
        <text x={x} y={291} fontSize={12}>
          {trough.boat_t > 0 ? `${w("scene.boat")} ${tonnes(trough.boat_t, 0)}` : w("scene.no_boat")}
        </text>
      </g>
    </g>
  );
}

/** The wheel with its two troughs, and beside it both troughs larger, with what each weighs. */
export function SceneView({ lift, shown, share }: { lift: Lift; shown: LiftFigures; share: number }) {
  const w = useWords();
  const color = useChartHue();
  const { rising, sinking, floor, half, perM } = TANK;
  const dry = floor - DEPTH_M * perM;
  const sign = Math.abs(shown.excess_t) < EQUAL_T ? "=" : shown.excess_t > 0 ? "<" : ">";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={w("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wheel lift={lift} share={share} />
      <Tank x={rising} name={w("scene.rising")} trough={shown.rising} hue={color(RISING_HUE)} />
      <Tank x={sinking} name={w("scene.sinking")} trough={shown.sinking} hue={color(SINKING_HUE)} />
      <line
        x1={rising - half}
        y1={dry}
        x2={sinking + half}
        y2={dry}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <text
        x={(rising + sinking) / 2}
        y={257}
        fontSize={17}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {sign}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 340, height: 196, left: 38, right: 326, top: 42, base: 164 } as const;
const SAMPLES = 60;

/** The motors' power over the half-turn, the friction's share dashed, naught as a line, and where the wheel stands. */
export function PowerChart({ lift, shown, share }: { lift: Lift; shown: LiftFigures; share: number }) {
  const w = useWords();
  const locale = useLocale();
  const color = useChartHue();
  const { left, right, top, base } = CHART;
  const high = Math.max(DRIVE_KW, shown.middle_kw) * 1.05;
  const low = Math.min(0, shown.middle_kw) * 1.05;
  const x = (s: number) => left + s * (right - left);
  const y = (kw: number) => base - ((kw - low) / (high - low)) * (base - top);
  const line = Array.from({ length: SAMPLES + 1 }, (_, k) => k / SAMPLES)
    .map((s) => `${x(s).toFixed(1)},${y(powerKw(lift, s)).toFixed(1)}`)
    .join(" ");
  const minutes = HALF_TURN_S / 60;
  const ticked = y(0) - y(DRIVE_KW) > 12;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_power")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" />
      <line
        x1={left}
        y1={y(DRIVE_KW)}
        x2={right}
        y2={y(DRIVE_KW)}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="4 3"
      />
      <polyline points={line} fill="none" stroke={color(RISING_HUE)} strokeWidth={2.2} />
      <circle cx={x(share)} cy={y(powerKw(lift, share))} r={5} fill={color(RISING_HUE)} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={8} y={14}>
          {w("power.axis")}
        </text>
        <text x={8} y={29}>
          {w("power.middle", { kw: formatNumber(shown.middle_kw, 1, locale) })}
        </text>
        <text x={left - 5} y={y(0) + 3} textAnchor="end">
          0
        </text>
        {ticked && (
          <text x={left - 5} y={y(DRIVE_KW) + 3} textAnchor="end">
            {formatNumber(DRIVE_KW, 1, locale)}
          </text>
        )}
        {Array.from({ length: minutes + 1 }, (_, k) => (
          <text key={k} x={x(k / minutes)} y={base + 14} textAnchor="middle">
            {k}
          </text>
        ))}
        <text x={right} y={base + 27} textAnchor="end">
          {w("power.minutes")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing: three bars, units a tonne. */
const TRICK = { width: 340, height: 212, base: 168, first: 16, step: 108, bar: 38, perT: 0.4 } as const;

/** A trough without a boat, with one let in through the gates, and with one lowered in behind shut gates. */
export function TrickView({ without, open, shut }: { without: Trough; open: Trough; shut: Trough }) {
  const w = useWords();
  const locale = useLocale();
  const color = useChartHue();
  const { base, first, step, bar, perT } = TRICK;
  const tonnes = (mass: number) => `${formatNumber(mass, 0, locale)} t`;
  const bars = [
    { key: "without", trough: without },
    { key: "open", trough: open },
    { key: "shut", trough: shut },
  ];
  const kinds = [
    { key: "steel", hue: "currentColor", opacity: 0.45 },
    { key: "water", hue: color(WATER_HUE), opacity: 0.55 },
    { key: "boat", hue: color(BOAT_HUE), opacity: 1 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={w("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={first - 6}
        y1={base - without.load_t * perT}
        x2={TRICK.width - 10}
        y2={base - without.load_t * perT}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {bars.map(({ key, trough }, k) => {
        const x = first + k * step;
        const masses = [EMPTY_T, trough.water_t, trough.boat_t];
        // The boat's words under the dashed line, or over it where the boat stands over it: never on it.
        const bottoms = [0, EMPTY_T, EMPTY_T + trough.water_t];
        return (
          <g key={key}>
            {masses.map(
              (mass, i) =>
                mass > 0 && (
                  <g key={kinds[i].key}>
                    <rect
                      x={x}
                      y={base - (bottoms[i] + mass) * perT}
                      width={bar}
                      height={mass * perT}
                      fill={kinds[i].hue}
                      fillOpacity={kinds[i].opacity}
                    />
                    <text
                      x={x + bar + 5}
                      y={base - (bottoms[i] + mass / 2) * perT + (i < 2 ? 4 : key === "shut" ? 0 : 9)}
                      fontSize={10}
                      className="fill-current"
                    >
                      {tonnes(mass)}
                    </text>
                  </g>
                ),
            )}
            <text x={x} y={base - trough.load_t * perT - 6} fontSize={13} fontWeight={600} className="fill-current">
              {tonnes(trough.load_t)}
            </text>
            <text x={x} y={base + 14} fontSize={10} className="fill-current">
              {w(`trick.${key}`)}
            </text>
          </g>
        );
      })}
      {kinds.map(({ key, hue, opacity }, k) => (
        <g key={key}>
          <rect x={first + k * step} y={194} width={9} height={9} fill={hue} fillOpacity={opacity} />
          <text x={first + k * step + 14} y={202} fontSize={10} className="fill-current">
            {w(`trick.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
