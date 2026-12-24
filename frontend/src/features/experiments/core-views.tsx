/**
 * The drawings of the page on the shadow of the earth's core: `EarthView` (the
 * earth cut open, the waves on their way through it and the stations round it),
 * `TimesChart` (how long the waves take over how far the station lies) and
 * `DepthView` (how deep a wave dips over how far it comes up).
 *
 * Apart from `core-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `core-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/core.ts`).
 */

import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  arrivals,
  branches,
  CORE_KM,
  EARTH_KM,
  fan,
  globeOf,
  LEAST_DEG,
  MOST_DEG,
  ray,
  shadow,
  type Arrival,
  type Globe,
  type Knee,
  type Listening,
} from "./simulate/core";
import { STAGE, VIEW_FRAME } from "./stage";

const MANTLE_HUE = 0;
const CORE_HUE = 1;
const INNER_HUE = 2;
const STATION_HUE = 3;
/** The colour of a wave by what turned it. */
const HUES: Record<Arrival["kind"], number> = {
  mantle: MANTLE_HUE,
  core: CORE_HUE,
  inner: INNER_HUE,
  bounce: INNER_HUE,
};
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The scene in its own units: the globe's middle and radius, and how far out the stations stand. */
const SCENE = { width: 420, height: 356, cx: 210, cy: 184, r: 148, out: 9 } as const;
/** A station stands on the ground every ten degrees, on both sides. */
const STATIONS = Array.from({ length: 35 }, (_, k) => (k + 1) * 10);

type Xy = readonly [x: number, y: number];

/** Where a point lies in the drawing, the quake on top; `side` −1 mirrors it to the left. */
function place(angle: number, r: number, side: number): Xy {
  const far = (r / EARTH_KM) * SCENE.r;
  return [SCENE.cx + side * far * Math.sin(angle), SCENE.cy - far * Math.cos(angle)];
}
const outside = (deg: number, out: number): Xy => place(radians(deg), EARTH_KM * (1 + out / SCENE.r), 1);

/** A ray as far as it has run by `seconds`, and its tip. */
function runOf(knees: readonly Knee[], seconds: number, side: number): { path: string; tip: Xy } {
  const points: Xy[] = [place(knees[0].angle, knees[0].r_km, side)];
  for (let i = 1; i < knees.length; i += 1) {
    const [a, b] = [knees[i - 1], knees[i]];
    if (seconds <= a.t_s) break;
    const to = place(b.angle, b.r_km, side);
    if (seconds >= b.t_s) {
      points.push(to);
      continue;
    }
    const from = points[points.length - 1];
    const share = (seconds - a.t_s) / (b.t_s - a.t_s);
    points.push([from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1])]);
  }
  const path = `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}`;
  return { path, tip: points[points.length - 1] };
}

/** What turned a drawn ray, by the deepest point it reaches. */
function hueOf(globe: Globe, knees: readonly Knee[]): number {
  const least = Math.min(...knees.map((k) => k.r_km));
  if (least >= globe.core_km) return MANTLE_HUE;
  return globe.inner_km > 0 && least <= globe.inner_km ? INNER_HUE : CORE_HUE;
}

/** The rays drawn for one earth and wave: traced once a setting. */
function useFan(globe: Globe) {
  return useMemo(
    () =>
      fan(globe).map((p) => {
        const knees = ray(globe, p);
        return { knees, hue: hueOf(globe, knees), ends: knees[knees.length - 1].r_km < EARTH_KM };
      }),
    [globe],
  );
}

/** The waves by the clock: every ray as far as it has run, its tip while it runs, a bar where it ended. */
function Waves({ globe, seconds }: { globe: Globe; seconds: number }) {
  const hue = useChartHue();
  const rays = useFan(globe);
  if (seconds <= 0) return null;
  return rays.flatMap(({ knees, hue: colour, ends }) =>
    [1, -1].map((side) => {
      const { path, tip } = runOf(knees, seconds, side);
      const runs = seconds < knees[knees.length - 1].t_s;
      return (
        <g key={`${knees[1].t_s} ${side}`}>
          <path d={path} fill="none" stroke={hue(colour)} strokeWidth={1.3} strokeOpacity={0.75} />
          {(runs || ends) && <circle cx={tip[0]} cy={tip[1]} r={runs ? 2.4 : 1.8} fill={hue(colour)} />}
        </g>
      );
    }),
  );
}

/** The mantle and the cores, by their names. */
function Inside({ globe, waves }: { globe: Globe; waves: ReactNode }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.core.scene.${key}`);
  const ring = (km: number) => (km / EARTH_KM) * SCENE.r;
  const word = (y: number, text: string) => (
    <text x={SCENE.cx} y={y} fontSize={12} textAnchor="middle" className="fill-current" {...HALO}>
      {text}
    </text>
  );
  return (
    <>
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.r} className="fill-current" fillOpacity={0.07} />
      {globe.core_km > 0 && (
        <circle cx={SCENE.cx} cy={SCENE.cy} r={ring(globe.core_km)} className="fill-current" fillOpacity={0.1} />
      )}
      {globe.inner_km > 0 && (
        <circle cx={SCENE.cx} cy={SCENE.cy} r={ring(globe.inner_km)} className="fill-current" fillOpacity={0.2} />
      )}
      {waves}
      <g fill="none" stroke="currentColor">
        <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.r} strokeWidth={1.5} />
        {globe.core_km > 0 && <circle cx={SCENE.cx} cy={SCENE.cy} r={ring(globe.core_km)} strokeOpacity={0.7} />}
        {globe.inner_km > 0 && <circle cx={SCENE.cx} cy={SCENE.cy} r={ring(globe.inner_km)} strokeOpacity={0.7} />}
      </g>
      {word(SCENE.cy - SCENE.r + 36, w("mantle"))}
      {globe.core_km > 0 && word(SCENE.cy - ring(globe.core_km) + 26, w("core"))}
      {globe.inner_km > 0 && word(SCENE.cy + 4, w("inner"))}
    </>
  );
}

/** A station: a triangle on the ground, filled once a wave has come up under it. */
function Station({ deg, heard, own = false }: { deg: number; heard: boolean; own?: boolean }) {
  const hue = useChartHue();
  const [half, high] = own ? [7, 13] : [3.4, 6.5];
  const foot = place(radians(deg), EARTH_KM, 1);
  return (
    <path
      d={`M0,${-high - 2} L${half},-2 L${-half},-2 Z`}
      transform={`translate(${foot[0].toFixed(1)},${foot[1].toFixed(1)}) rotate(${deg})`}
      fill={heard ? hue(STATION_HUE) : "var(--bg-surface-2)"}
      stroke={own || heard ? hue(STATION_HUE) : "currentColor"}
      strokeWidth={own ? 2 : 1}
    />
  );
}

/** The part of the ground where no wave came up, on both sides. */
function Shade({ from, to }: { from: number; to: number }) {
  const out = SCENE.r + 5;
  const arc = (side: number) => {
    const [a, b] = [from, to].map((deg) => place(radians(deg), (EARTH_KM * out) / SCENE.r, side));
    return `M${a[0]},${a[1]} A${out},${out} 0 0 ${side > 0 ? 1 : 0} ${b[0]},${b[1]}`;
  };
  return [1, -1].map((side) => (
    <path key={side} d={arc(side)} fill="none" stroke="currentColor" strokeWidth={10} strokeOpacity={0.45} />
  ));
}

/** The shadow's name, inside the globe on the left: beside it a long word would leave the drawing. */
function ShadeName({ from, to }: { from: number; to: number }) {
  const { t } = useTranslation();
  // Never lower than the empty mantle beside the core is wide enough for a word.
  const at = outside(-Math.min((from + to) / 2, 130), -28);
  return (
    <text x={at[0]} y={at[1] + 4} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current" {...HALO}>
      {t("experiments.core.scene.shadow")}
    </text>
  );
}

/** When the first wave comes up at each of the drawn stations, or never. */
function useHeard(globe: Globe): (seconds: number, k: number) => boolean {
  const first = useMemo(
    () => STATIONS.map((deg) => arrivals(globe, deg > 180 ? 360 - deg : deg)[0]?.t_s ?? Infinity),
    [globe],
  );
  return (seconds, k) => seconds >= first[k];
}

/** The station under the pointer, whole degrees from the quake on either side. */
function stationAt(svg: SVGSVGElement, e: PointerEvent): number | null {
  const p = svgPoint(svg, e.clientX, e.clientY);
  if (!p) return null;
  const deg = (Math.atan2(Math.abs(p[0] - SCENE.cx), SCENE.cy - p[1]) * 180) / Math.PI;
  return clamp(Math.round(deg), LEAST_DEG, MOST_DEG);
}

/**
 * The earth cut open, the quake on top: its waves run down and up again on both
 * sides as the clock goes, the stations light up where one comes up, and the
 * wave that reaches the reader's own station first is drawn thicker. Once every
 * wave has come up, the ground none of them reached is marked. A drag along the
 * ground moves the reader's station.
 */
export function EarthView({
  asked,
  seconds,
  done,
  onStation,
}: {
  asked: Listening;
  seconds: number;
  done: boolean;
  onStation?: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef(false);
  const globe = globeOf(asked.earth, asked.wave);
  const heard = useHeard(globe);
  const own = useMemo(() => {
    const first = arrivals(globe, asked.station_deg)[0];
    // A wave that went round past the far side comes to the same station from the other side.
    return first && { ...first, knees: ray(globe, first.p), side: first.angle_deg > 180 ? -1 : 1 };
  }, [globe, asked.station_deg]);
  const dark = done ? shadow(globe) : null;
  const label = outside(asked.station_deg, 21);
  const quake = outside(0, 0);

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!held.current || !onStation) return;
    const deg = stationAt(event.currentTarget, event);
    if (deg !== null) onStation(deg);
  };
  const grab = (event: PointerEvent<SVGGElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    const deg = svg && stationAt(svg, event);
    if (!svg || deg === null || !onStation) return;
    svg.setPointerCapture?.(event.pointerId);
    held.current = true;
    onStation(deg);
  };
  const release = () => {
    held.current = false;
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.core.view_earth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={onStation ? move : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {dark && <Shade from={dark[0]} to={dark[1]} />}
      <Inside
        globe={globe}
        waves={
          <>
            <Waves globe={globe} seconds={seconds} />
            {own && seconds > 0 && (
              <path
                d={runOf(own.knees, seconds, own.side).path}
                fill="none"
                stroke={hue(HUES[own.kind])}
                strokeWidth={3.5}
              />
            )}
          </>
        }
      />
      {dark && <ShadeName from={dark[0]} to={dark[1]} />}
      {STATIONS.map((deg, k) => (
        <Station key={deg} deg={deg} heard={heard(seconds, k)} />
      ))}
      <Station deg={asked.station_deg} heard={own !== undefined && seconds >= own.t_s} own />
      <text
        x={label[0]}
        y={label[1] + (asked.station_deg > 150 ? 8 : 4)}
        fontSize={13}
        fontWeight={600}
        textAnchor={asked.station_deg > 165 ? "middle" : "start"}
        className="fill-current"
      >
        {`${formatNumber(asked.station_deg, 0, locale)}°`}
      </text>
      <circle cx={quake[0]} cy={quake[1]} r={6} fill={hue(CORE_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
      <text x={quake[0]} y={quake[1] - 13} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.core.scene.quake")}
      </text>
      {onStation && (
        <g ref={holdTouch} className="cursor-grab" onPointerDown={grab}>
          {/* A band along the ground: wide enough for a finger. */}
          <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.r + 6} fill="none" stroke="transparent" strokeWidth={44} />
        </g>
      )}
    </svg>
  );
}

/** The chart's frame in its own units, and the degrees along its foot. */
const CHART = { width: 420, height: 206, left: 30, right: 402, top: 22, base: 168 } as const;
const DEGREES = [0, 30, 60, 90, 120, 150, 180];

/**
 * How long the waves take over how far the station lies: the curve every quake
 * writes, drawn as far as the clock has come. Where it has a gap, no wave comes
 * up; where it has two branches, two waves come one after the other.
 */
export function TimesChart({ asked, seconds, end }: { asked: Listening; seconds: number; end: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const globe = globeOf(asked.earth, asked.wave);
  const most = Math.ceil(end / 300) * 5;
  const x = (deg: number) => CHART.left + (deg / 180) * (CHART.right - CHART.left);
  const y = (s: number) => CHART.base - (s / 60 / most) * (CHART.base - CHART.top);
  const fold = (deg: number) => (deg > 180 ? 360 - deg : deg);
  const own = arrivals(globe, asked.station_deg).filter((up) => up.t_s <= seconds);
  const minutes = Array.from({ length: most / 5 + 1 }, (_, k) => 5 * k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.core.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {minutes.map((min) => (
        <g key={min}>
          <line
            x1={CHART.left}
            y1={y(min * 60)}
            x2={CHART.right}
            y2={y(min * 60)}
            stroke="currentColor"
            opacity={0.15}
          />
          <text x={CHART.left - 5} y={y(min * 60) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(min, 0, locale)}
          </text>
        </g>
      ))}
      {DEGREES.map((deg) => (
        <text key={deg} x={x(deg)} y={CHART.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text x={6} y={13} fontSize={11} className="fill-current">
        {t("experiments.core.times.axis_time")}
      </text>
      <text x={CHART.right} y={CHART.height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.core.times.axis_station")}
      </text>
      <line
        x1={x(asked.station_deg)}
        y1={CHART.top}
        x2={x(asked.station_deg)}
        y2={CHART.base}
        stroke={hue(STATION_HUE)}
        strokeDasharray="3 3"
        strokeWidth={1.5}
      />
      {branches(globe).map((run) => (
        <polyline
          key={run[0].p}
          points={run
            .filter((up) => up.t_s <= seconds)
            .map((up) => `${x(fold(up.angle_deg)).toFixed(1)},${y(up.t_s).toFixed(1)}`)
            .join(" ")}
          fill="none"
          stroke={hue(HUES[run[0].kind])}
          strokeWidth={2}
        />
      ))}
      <line
        x1={CHART.left}
        y1={y(Math.min(seconds, most * 60))}
        x2={CHART.right}
        y2={y(Math.min(seconds, most * 60))}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {own.map((up) => (
        <circle key={up.p} cx={x(asked.station_deg)} cy={y(up.t_s)} r={4} fill={hue(STATION_HUE)} />
      ))}
    </svg>
  );
}

/** The trick's frame in its own units, and the depths along its side, km. */
const DEPTH = { width: 360, height: 238, left: 38, right: 344, top: 40, base: 222 } as const;
const DEPTHS = [0, 1000, 2000, 3000, 4000, 5000, 6000];

/**
 * How deep a P wave dips that comes up at a distance, in the mantle's own
 * speeds: solid as far as it comes up on the real earth, dashed where the core
 * is in the way. The straight way there, dotted, would stay far higher.
 */
export function DepthView({ asked }: { asked: Listening | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const globe = globeOf("none", "p");
  const last = shadow(globeOf("liquid", "p"))?.[0] ?? MOST_DEG;
  const x = (deg: number) => DEPTH.left + (deg / 180) * (DEPTH.right - DEPTH.left);
  const y = (km: number) => DEPTH.top + (km / EARTH_KM) * (DEPTH.base - DEPTH.top);
  const curve = branches(globe)[0].map((up) => [up.angle_deg, EARTH_KM - up.least_km] as const);
  const edge = [last, EARTH_KM - CORE_KM] as const;
  const line = (from: number, to: number) =>
    [...curve, edge]
      .sort((a, b) => a[1] - b[1])
      .filter(([deg]) => deg >= from && deg <= to)
      .map(([deg, km]) => `${x(deg).toFixed(1)},${y(km).toFixed(1)}`)
      .join(" ");
  const chord = Array.from({ length: 61 }, (_, k) => k * 3).map(
    (deg) => `${x(deg).toFixed(1)},${y(EARTH_KM * (1 - Math.cos(radians(deg / 2)))).toFixed(1)}`,
  );
  const own = asked && arrivals(globe, asked.station_deg)[0];
  const core = y(EARTH_KM - CORE_KM);
  return (
    <svg
      viewBox={`0 0 ${DEPTH.width} ${DEPTH.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.core.view_depth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={DEPTH.left}
        y={core}
        width={DEPTH.right - DEPTH.left}
        height={DEPTH.base - core}
        className="fill-current"
        fillOpacity={0.1}
      />
      <line x1={DEPTH.left} y1={DEPTH.top} x2={DEPTH.right} y2={DEPTH.top} stroke="currentColor" />
      <line x1={DEPTH.left} y1={core} x2={DEPTH.right} y2={core} stroke="currentColor" strokeOpacity={0.6} />
      {DEGREES.map((deg) => (
        <text key={deg} x={x(deg)} y={DEPTH.top - 5} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      {DEPTHS.map((km) => (
        <text key={km} x={DEPTH.left - 4} y={y(km) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.core.depth.axis_depth")}
      </text>
      <text x={DEPTH.right} y={12} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.core.depth.axis_station")}
      </text>
      <polyline points={chord.join(" ")} fill="none" stroke="currentColor" strokeDasharray="1 4" strokeWidth={2} />
      <polyline points={line(0, last)} fill="none" stroke={hue(MANTLE_HUE)} strokeWidth={2.5} />
      <polyline
        points={line(last, 180)}
        fill="none"
        stroke={hue(MANTLE_HUE)}
        strokeOpacity={0.6}
        strokeDasharray="5 4"
        strokeWidth={2}
      />
      <line x1={x(last)} y1={DEPTH.top} x2={x(last)} y2={core} stroke={hue(CORE_HUE)} strokeWidth={1.5} />
      <circle cx={x(last)} cy={core} r={4.5} fill={hue(CORE_HUE)} />
      <text x={x(last) + 6} y={DEPTH.top + 14} fontSize={10} className="fill-current" {...HALO}>
        {t("experiments.core.depth.last")}
      </text>
      <text x={DEPTH.left + 8} y={DEPTH.base - 8} fontSize={10} className="fill-current">
        {t("experiments.core.depth.core")}
      </text>
      {own && (
        <circle
          cx={x(asked.station_deg)}
          cy={y(EARTH_KM - own.least_km)}
          r={6}
          fill="none"
          stroke={hue(STATION_HUE)}
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
