/**
 * The drawings of the rijke exhibit's page: `TubeView`.
 *
 * Apart from `rijke-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `rijke-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import { HIGHEST, MOST_K, motionShare, pressureShare, type Tube } from "./simulate/rijke";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing, in its own units: the tube's inside from `TOP` to `BOTTOM`,
 *  `WIDTH` wide (not to scale: a tube 23 times as long as it is wide would be
 *  a line on a phone), and the standing wave's two curves beside it. */
const TOP = 30;
const BOTTOM = 330;
const LEFT = 64;
const WIDTH = 40;
const P_AXIS = 152;
const U_AXIS = 206;
const SWING = 22;
const WAVE_POINTS = 61;
const WISP_M = 0.06;
/** Heat in its own colours, the same in light and dark: the cool air coming in,
 *  the warm air leaving the grid, and the grid glowing. */
const COOL = "#60a5fa";
const WARM = "#f97316";
const GLOW = "#ef4444";
export const PRESSURE_HUE = 0;
export const MOTION_HUE = 3;

export interface Motion {
  /** The swing, as a share of its full size. */
  amp: number;
  /** The strobe's phase of the standing wave. */
  phase: number;
  /** How far the cool air below the grid and the warm air above it have come, m. */
  cool: number;
  warm: number;
}

/** A path through `points`. */
const pathOf = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

/** The tube upright, open at both ends: the grid in it (a grip beside it to
 *  slide it, given `onGrid`), the cool air coming in below and the warm air
 *  leaving above, and beside the tube the standing wave, the pressure's swing
 *  and the air's, as a strobe shows them. */
export function TubeView({
  tube,
  x,
  warming,
  motion,
  onGrid,
}: {
  tube: Tube;
  x: number;
  warming: number;
  motion: Motion;
  onGrid?: (x: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const scale = (BOTTOM - TOP) / tube.length_m;
  const at = (m: number) => BOTTOM - m * scale;
  const gridY = at(x);
  const right = LEFT + WIDTH;
  const heat = warming / MOST_K;
  const slide = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (p && onGrid) onGrid(Math.min(HIGHEST * tube.length_m, Math.max(0, (BOTTOM - p[1]) / scale)));
  };
  // The wisps of air: below the grid at the draft's speed, above it faster by
  // as much as the warm air has grown, both drawn slowed down.
  const wisps = (from: number, to: number, travelled: number) => {
    const out: number[] = [];
    for (let m = from + (travelled % WISP_M); m < to; m += WISP_M) out.push(m);
    return out;
  };
  const half = WISP_M / 2;
  const cool = warming > 0 ? [wisps(0, x, motion.cool), wisps(0, x, motion.cool + half)] : [[], []];
  const warm =
    warming > 0 ? [wisps(x, tube.length_m, motion.warm), wisps(x, tube.length_m, motion.warm + half)] : [[], []];
  const wave = Array.from({ length: WAVE_POINTS }, (_, k) => (k / (WAVE_POINTS - 1)) * tube.length_m);
  const pressure = pathOf(
    wave.map((m) => [P_AXIS + SWING * motion.amp * pressureShare(tube, m) * Math.cos(motion.phase), at(m)]),
  );
  const air = pathOf(
    wave.map((m) => [U_AXIS - SWING * motion.amp * motionShare(tube, m) * Math.sin(motion.phase), at(m)]),
  );
  // The band each swings within, the strobe's line inside it.
  const band = (axis: number, share: (m: number) => number) =>
    `${pathOf([
      ...wave.map((m): [number, number] => [axis + SWING * motion.amp * Math.abs(share(m)), at(m)]),
      ...[...wave].reverse().map((m): [number, number] => [axis - SWING * motion.amp * Math.abs(share(m)), at(m)]),
    ])} Z`;
  const pressureBand = band(P_AXIS, (m) => pressureShare(tube, m));
  const airBand = band(U_AXIS, (m) => motionShare(tube, m));
  const loud = Math.min(1, motion.amp);
  return (
    <svg
      ref={svg}
      viewBox="0 0 240 360"
      role={onGrid ? "group" : "img"}
      aria-label={t("experiments.rijke.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onGrid ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) slide(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      {/* The sound leaving both open ends. */}
      {loud > 0.05 &&
        [1, 2, 3].map((k) => (
          <g key={k} fill="none" stroke="currentColor" strokeOpacity={loud * (1 - k / 4)} strokeWidth={1.2}>
            <path d={`M ${LEFT + 4} ${TOP - 4 * k} Q ${LEFT + WIDTH / 2} ${TOP - 9 * k} ${right - 4} ${TOP - 4 * k}`} />
            <path
              d={`M ${LEFT + 4} ${BOTTOM + 4 * k} Q ${LEFT + WIDTH / 2} ${BOTTOM + 9 * k} ${right - 4} ${BOTTOM + 4 * k}`}
            />
          </g>
        ))}
      {cool.flatMap((column, side) =>
        column.map((m, i) => (
          <circle key={`c${side}-${i}`} cx={LEFT + WIDTH / 2 + (side ? 8 : -8)} cy={at(m)} r={2} fill={COOL} />
        )),
      )}
      {warm.flatMap((column, side) =>
        column.map((m, i) => (
          <circle
            key={`w${side}-${i}`}
            cx={LEFT + WIDTH / 2 + (side ? -8 : 8)}
            cy={at(m)}
            r={2.4}
            fill={WARM}
            fillOpacity={0.35 + 0.65 * heat}
          />
        )),
      )}
      <line x1={LEFT} y1={TOP} x2={LEFT} y2={BOTTOM} stroke="currentColor" strokeWidth={2.5} />
      <line x1={right} y1={TOP} x2={right} y2={BOTTOM} stroke="currentColor" strokeWidth={2.5} />
      {/* The quarter and the middle, on the tube's left. */}
      {[
        [0.25, "¼"],
        [0.5, "½"],
      ].map(([share, label]) => (
        <g key={label as string}>
          <line
            x1={LEFT - 6}
            y1={at((share as number) * tube.length_m)}
            x2={LEFT}
            y2={at((share as number) * tube.length_m)}
            stroke="currentColor"
          />
          <text
            x={LEFT - 9}
            y={at((share as number) * tube.length_m) + 3}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
          >
            {label}
          </text>
        </g>
      ))}
      <g
        ref={onGrid ? holdTouch : undefined}
        className={onGrid ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onGrid) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          slide(e);
        }}
      >
        <line
          x1={LEFT + 2}
          y1={gridY}
          x2={right - 2}
          y2={gridY}
          stroke={warming > 0 ? GLOW : "currentColor"}
          strokeOpacity={warming > 0 ? 0.45 + 0.55 * heat : 0.7}
          strokeWidth={4}
          strokeDasharray="2 2"
        />
        {onGrid && <circle cx={LEFT - 24} cy={gridY} r={6} className="fill-current text-brand" />}
        {/* A larger target than the grip, for a finger. */}
        {onGrid && <rect x={LEFT - 34} y={gridY - 12} width={WIDTH + 38} height={24} fill="transparent" />}
      </g>
      {/* The standing wave beside the tube: the pressure's swing and the air's. */}
      <line x1={P_AXIS} y1={TOP} x2={P_AXIS} y2={BOTTOM} stroke="currentColor" strokeDasharray="3 4" />
      <line x1={U_AXIS} y1={TOP} x2={U_AXIS} y2={BOTTOM} stroke="currentColor" strokeDasharray="3 4" />
      <line x1={right + 6} y1={gridY} x2={234} y2={gridY} stroke={GLOW} strokeOpacity={0.35} />
      <path d={pressureBand} fill={hue(PRESSURE_HUE)} fillOpacity={0.15} stroke="none" />
      <path d={airBand} fill={hue(MOTION_HUE)} fillOpacity={0.15} stroke="none" />
      <path d={pressure} fill="none" stroke={hue(PRESSURE_HUE)} strokeWidth={2.5} />
      <path d={air} fill="none" stroke={hue(MOTION_HUE)} strokeWidth={2.5} />
      <text x={P_AXIS} y={TOP - 12} fontSize={9} textAnchor="middle" fill={hue(PRESSURE_HUE)}>
        {t("experiments.rijke.play.pressure")}
      </text>
      <text x={U_AXIS} y={TOP - 12} fontSize={9} textAnchor="middle" fill={hue(MOTION_HUE)}>
        {t("experiments.rijke.play.motion")}
      </text>
    </svg>
  );
}
