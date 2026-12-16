/**
 * The drawings of the terrella's page: `SideView` (the globe, its field lines,
 * Störmer's forbidden ring and the electrons flying in), `PoleView` (the strikes
 * seen from above the north pole and from below the south pole) and
 * `LatitudeView` (the strikes counted by their magnetic latitude).
 *
 * Apart from `terrella-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `terrella-sections.tsx`
 * the text, and this file the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Frame, Vec } from "./simulate/terrella";
import { VIEW_FRAME } from "./stage";

/** The side view, globe radii: x to the right, z up. */
const SIDE = { x: 5.5, z: 4 } as const;
/** The field lines drawn: where each crosses the magnet's equator, globe radii. */
const LINES = [1.5, 2.2, 3.2, 4.8, 7.5, 12];
/** Points along a field line or Störmer's boundary. */
const POINTS = 48;
/** A strike's dot, globe radii in the side view, px in the pole view. */
const DOT = 0.06;
const POLE_DOT = 1.6;
const ELECTRON_HUE = 0;
const STRIKE_HUE = 2;
const FIELD_HUE = 4;

/** One strike as the views draw it: where on the globe, its magnetic latitude, °. */
export interface Strike {
  at: Vec;
  lat: number;
}

const f2 = (v: number) => v.toFixed(3);

/** The magnet's equator's direction in the drawing's plane, perpendicular to its axis. */
const across = (f: Frame): [number, number] => [f.mz, -f.mx];

/** A curve in the magnet's meridian plane, `r(λ)` for λ from −90° to 90°, on
 *  both sides of its axis, as an SVG path in the side view (z drawn up). */
function meridian(f: Frame, radius: (lat: number) => number, from = -Math.PI / 2, to = Math.PI / 2): string {
  const [ex, ez] = across(f);
  const out: string[] = [];
  for (const side of [1, -1]) {
    for (let i = 0; i <= POINTS; i++) {
      const lat = from + ((to - from) * i) / POINTS;
      const r = radius(lat);
      const rho = side * r * Math.cos(lat);
      const zeta = r * Math.sin(lat);
      const x = rho * ex + zeta * f.mx;
      const z = rho * ez + zeta * f.mz;
      out.push(`${i === 0 ? "M" : "L"} ${f2(x)} ${f2(-z)}`);
    }
  }
  return out.join(" ");
}

/** Dots as one path: a circle of radius `r` at each point. */
function dots(points: readonly [number, number][], r: number): string {
  return points
    .map(([x, y]) => `M ${f2(x - r)} ${f2(y)} a ${r} ${r} 0 1 0 ${f2(2 * r)} 0 a ${r} ${r} 0 1 0 ${f2(-2 * r)} 0`)
    .join(" ");
}

/** An electron in flight: the part of its path flown so far. */
export interface Trail {
  points: readonly Vec[];
}

/**
 * The globe from the side, the stream coming in from the left: the magnet's
 * field lines, Störmer's forbidden ring round its equator (dashed), the
 * electrons in flight and the strikes glowing on the globe (fainter behind it).
 */
export function SideView({
  frame,
  stormer,
  trails,
  strikes,
  label,
}: {
  frame: Frame;
  /** Störmer's length, globe radii. */
  stormer: number;
  trails: readonly Trail[];
  strikes: readonly Strike[];
  label: string;
}) {
  const hue = useChartHue();
  const lines = useMemo(
    () =>
      LINES.map((l) => {
        const top = Math.acos(Math.sqrt(1 / l));
        return meridian(frame, (lat) => l * Math.cos(lat) * Math.cos(lat), -top, top);
      }),
    [frame],
  );
  const ring = useMemo(
    () =>
      meridian(frame, (lat) => {
        const c = Math.cos(lat);
        return (stormer * c * c) / (1 + Math.sqrt(1 + c * c * c));
      }),
    [frame, stormer],
  );
  const front = strikes.filter((s) => s.at[1] <= 0).map((s): [number, number] => [s.at[0], -s.at[2]]);
  const back = strikes.filter((s) => s.at[1] > 0).map((s): [number, number] => [s.at[0], -s.at[2]]);
  return (
    <svg
      viewBox={`${-SIDE.x} ${-SIDE.z} ${2 * SIDE.x} ${2 * SIDE.z}`}
      role="img"
      aria-label={label}
      className={`select-none ${VIEW_FRAME}`}
    >
      {lines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={hue(FIELD_HUE)} strokeOpacity={0.45} strokeWidth={0.03} />
      ))}
      <path
        d={ring}
        fill="currentColor"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeWidth={0.03}
        strokeDasharray="0.12 0.1"
      />
      <circle r={1} fill="currentColor" fillOpacity={0.25} stroke="currentColor" strokeWidth={0.03} />
      <line
        x1={-1.25 * frame.mx}
        y1={1.25 * frame.mz}
        x2={1.25 * frame.mx}
        y2={-1.25 * frame.mz}
        stroke="currentColor"
        strokeWidth={0.04}
      />
      <text x={1.45 * frame.mx} y={-1.45 * frame.mz + 0.15} fontSize={0.42} textAnchor="middle" fill="currentColor">
        N
      </text>
      <path d={dots(back, DOT)} fill={hue(STRIKE_HUE)} fillOpacity={0.35} />
      <path d={dots(front, DOT * 1.3)} fill={hue(STRIKE_HUE)} fillOpacity={0.95} />
      {trails.map((trail, i) => (
        <path
          key={i}
          d={trail.points.map((p, k) => `${k === 0 ? "M" : "L"} ${f2(p[0])} ${f2(-p[2])}`).join(" ")}
          fill="none"
          stroke={hue(ELECTRON_HUE)}
          strokeOpacity={0.8}
          strokeWidth={0.04}
        />
      ))}
    </svg>
  );
}

/** The pole view's discs: each this radius, px, their centres. */
const DISC = 50;
const CENTRES = [60, 180] as const;
const POLE_HEIGHT = 128;

/**
 * The strikes seen from above the north pole (left) and from below the south
 * pole (right), each hemisphere drawn as it looks from straight over its pole:
 * the circles of 30° and 60° latitude, Störmer's latitude dashed, the stream
 * coming in from the left.
 */
export function PoleView({
  frame,
  strikes,
  limitDeg,
  label,
}: {
  frame: Frame;
  strikes: readonly Strike[];
  limitDeg: number;
  label: string;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [ex, ez] = across(frame);
  const at = (s: Strike, k: number): [number, number] => {
    const right = s.at[0] * ex + s.at[2] * ez;
    const up = (k === 0 ? 1 : -1) * s.at[1];
    return [CENTRES[k] + DISC * right, POLE_HEIGHT / 2 - DISC * up];
  };
  const limit = DISC * Math.cos((limitDeg * Math.PI) / 180);
  return (
    <svg viewBox={`0 0 240 ${POLE_HEIGHT}`} role="img" aria-label={label} className={`select-none ${VIEW_FRAME}`}>
      {CENTRES.map((cx, k) => (
        <g key={cx}>
          <circle cx={cx} cy={POLE_HEIGHT / 2} r={DISC} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
          {[30, 60].map((lat) => (
            <circle
              key={lat}
              cx={cx}
              cy={POLE_HEIGHT / 2}
              r={DISC * Math.cos((lat * Math.PI) / 180)}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.4}
              strokeWidth={0.6}
            />
          ))}
          {limit > 0.5 && (
            <circle cx={cx} cy={POLE_HEIGHT / 2} r={limit} fill="none" stroke="currentColor" strokeDasharray="3 2" />
          )}
          <path
            d={dots(
              strikes.filter((s) => (k === 0 ? s.lat > 0 : s.lat < 0)).map((s) => at(s, k)),
              POLE_DOT,
            )}
            fill={hue(STRIKE_HUE)}
            fillOpacity={0.9}
          />
          <text x={cx} y={11} fontSize={10} textAnchor="middle" fill="currentColor">
            {t(`experiments.terrella.play.${k === 0 ? "north" : "south"}`)}
          </text>
          <path
            d={`M ${cx - DISC - 8} ${POLE_HEIGHT / 2} l 7 0 m -3 -3 l 3 3 l -3 3`}
            fill="none"
            stroke={hue(ELECTRON_HUE)}
          />
        </g>
      ))}
    </svg>
  );
}

/** The latitude chart: bins of this many degrees; its box and plot. */
const BIN_DEG = 3;
const PLOT = { width: 320, height: 150, left: 16, right: 312, top: 10, bottom: 124 } as const;

/** The strikes counted in bins of 3° of magnetic latitude, south to north. */
function binned(strikes: readonly Strike[]): number[] {
  const counts = new Array<number>(180 / BIN_DEG).fill(0);
  for (const s of strikes) counts[Math.min(counts.length - 1, Math.floor((s.lat + 90) / BIN_DEG))] += 1;
  return counts;
}

/**
 * How many strikes at each magnetic latitude, south on the left, north on the
 * right; Störmer's latitude dashed on both sides.
 */
export function LatitudeView({ strikes, limitDeg }: { strikes: readonly Strike[]; limitDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const counts = binned(strikes);
  const tallest = Math.max(1, ...counts);
  const xOf = (lat: number) => PLOT.left + ((lat + 90) / 180) * (PLOT.right - PLOT.left);
  const width = (PLOT.right - PLOT.left) / counts.length;
  const height = PLOT.bottom - PLOT.top;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.terrella.chart.label", { count: String(strikes.length) })}
      className={`select-none ${VIEW_FRAME}`}
      data-no-dock
    >
      {counts.map((c, i) =>
        c > 0 ? (
          <rect
            key={i}
            x={PLOT.left + i * width + 0.4}
            y={PLOT.bottom - (c / tallest) * height}
            width={width - 0.8}
            height={(c / tallest) * height}
            fill={hue(STRIKE_HUE)}
            fillOpacity={0.8}
          />
        ) : null,
      )}
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke="currentColor" />
      {[-90, -60, -30, 0, 30, 60, 90].map((lat) => (
        <text key={lat} x={xOf(lat)} y={PLOT.bottom + 12} fontSize={9} textAnchor="middle" fill="currentColor">
          {`${formatNumber(lat, 0, locale)}°`}
        </text>
      ))}
      {limitDeg > 0 &&
        [-limitDeg, limitDeg].map((lat) => (
          <line
            key={lat}
            x1={xOf(lat)}
            x2={xOf(lat)}
            y1={PLOT.top}
            y2={PLOT.bottom}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
        ))}
      <text x={PLOT.width / 2} y={PLOT.height - 2} fontSize={9} textAnchor="middle" fill="currentColor">
        {t("experiments.terrella.chart.axis")}
      </text>
    </svg>
  );
}
