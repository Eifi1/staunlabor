/**
 * The drawings of the rolling ship's page: `SceneView`, `TraceChart`, `NeededMap`, `BeatChart`.
 *
 * Apart from `rolling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `rolling-sections.tsx` the text below it, and this file the drawings.
 * Every heel, beat and height is the port's (`simulate/rolling.ts`). The ship is a sketch with the
 * length, beam, depth and draught of the C11 class; its bow, its stern and its containers are ours.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIRST,
  HEIGHTS_M,
  SHIP_M,
  SPEEDS_KN,
  START,
  STEP_S,
  VANISH_DEG,
  advance,
  neededM,
  type Roll,
  type RollFigures,
  type Voyage,
} from "./simulate/rolling";
import { STAGE, VIEW_FRAME } from "./stage";

const HULL_HUE = 0;
const WATER_HUE = 2;
const STIFF_HUE = 3;
const HEEL_HUE = 4;

const DEG = 180 / Math.PI;
const TURN = 2 * Math.PI;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** One moment of the ship's track, as the chart keeps it. */
export interface Moment {
  t: number;
  phase: number;
  heel: number;
}

/** The scene in its own units: the ship from the side on the left, from behind on the right. */
const SCENE = { width: 480, height: 300 } as const;
const SIDE_VIEW = { left: 10, right: 250, x: 130, y: 96, floor: 146, perM: 0.5, upPerM: 1.5 } as const;
const STERN = { left: 264, right: 470, x: 367, y: 158, floor: 262, half: 52, deck: -31.5, keel: 32, top: -76 } as const;
const GAUGE = { left: 20, width: 220, y: 184, height: 12 } as const;

/** The side of the ship, bow to the right, both ends flared; the waterline at naught, heights threefold. */
const PROFILE = "M-66,-18 L74,-18 L58,2 L54,18 L-50,18 L-58,4 Z";

/** The ship from the side on the waves it meets: a crest amidships as the phase passes π. */
function FromTheSide({ voyage, figures, phase }: { voyage: Voyage; figures: RollFigures; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, x, y, floor, perM, upPerM } = SIDE_VIEW;
  // Oblique waves are longer along the ship than across their own crests.
  const along = figures.length_m / Math.cos(voyage.heading_deg / DEG);
  const up = (px: number) => -(voyage.wave_m / 2) * upPerM * Math.cos(phase + (TURN * px) / (along * perM));
  const surface = Array.from({ length: 61 }, (_, k): [number, number] => {
    const px = left + ((right - left) * k) / 60;
    return [px, y - up(px - x)];
  });
  // The ship rides on the mean height and slope of the water along it.
  const half = (SHIP_M * perM) / 2;
  const under = Array.from({ length: 9 }, (_, k) => (half * (k - 4)) / 4);
  const ride = under.reduce((sum, px) => sum + up(px), 0) / under.length;
  const slope = under.reduce((sum, px) => sum + px * up(px), 0) / under.reduce((sum, px) => sum + px * px, 0);
  const sea = hue(WATER_HUE);
  return (
    <g>
      <text x={x} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.rolling.scene.side")}
      </text>
      <g transform={`translate(${x} ${(y - ride).toFixed(2)}) rotate(${(-Math.atan(slope) * DEG).toFixed(2)})`}>
        <g fill={hue(STIFF_HUE)} fillOpacity={0.5} stroke="currentColor" strokeWidth={0.6}>
          {Array.from({ length: 9 }, (_, k) => (
            <rect key={k} x={-46 + 11.5 * k} y={-40} width={10.5} height={22} />
          ))}
        </g>
        <rect x={-62} y={-48} width={11} height={30} className="fill-surface" stroke="currentColor" />
        <path d={PROFILE} fill={hue(HULL_HUE)} stroke="currentColor" />
      </g>
      <polygon points={points([...surface, [right, floor], [left, floor]])} fill={sea} fillOpacity={0.35} />
      <polyline points={points(surface)} fill="none" stroke={sea} strokeWidth={1.8} />
    </g>
  );
}

/** How stiffly the ship stands now, against calm water in the bar's middle. */
function StiffnessBar({ share, phase }: { share: number; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, width, y, height } = GAUGE;
  const middle = left + width / 2;
  return (
    <g>
      <text x={middle} y={y - 9} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.rolling.scene.stiff")}
      </text>
      <rect
        x={left}
        y={y}
        width={(width / 2) * (1 + share * Math.cos(phase))}
        height={height}
        fill={hue(STIFF_HUE)}
        fillOpacity={0.8}
      />
      <rect x={left} y={y} width={width} height={height} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <line x1={middle} y1={y - 3} x2={middle} y2={y + height + 3} stroke="currentColor" strokeWidth={1.5} />
      <text x={middle} y={y + height + 15} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.rolling.scene.calm")}
      </text>
    </g>
  );
}

/** The ship from behind, heeled, its containers on deck. */
function FromBehind({ heel }: { heel: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, x, y, floor, half, deck, keel, top } = STERN;
  const box = { width: (2 * half) / 8, height: (deck - top) / 4 };
  const sea = hue(WATER_HUE);
  return (
    <g>
      <text x={x} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.rolling.scene.behind")}
      </text>
      <g transform={`translate(${x} ${y}) rotate(${(heel * DEG).toFixed(2)})`}>
        <g fill={hue(STIFF_HUE)} fillOpacity={0.5} stroke="currentColor" strokeWidth={0.8}>
          {Array.from({ length: 32 }, (_, k) => (
            <rect
              key={k}
              x={-half + box.width * (k % 8)}
              y={top + box.height * Math.floor(k / 8)}
              width={box.width}
              height={box.height}
            />
          ))}
        </g>
        <path
          d={`M${-half},${deck} L${half},${deck} L${half},${keel - 12} Q${half},${keel} ${half - 12},${keel} L${12 - half},${keel} Q${-half},${keel} ${-half},${keel - 12} Z`}
          fill={hue(HULL_HUE)}
          stroke="currentColor"
        />
        <line x1={0} y1={top - 10} x2={0} y2={keel} stroke="currentColor" strokeDasharray="4 3" />
      </g>
      <line x1={x} y1={y} x2={x} y2={y + top - 14} stroke={hue(HEEL_HUE)} strokeWidth={1.4} />
      <rect x={left} y={y} width={right - left} height={floor - y} fill={sea} fillOpacity={0.35} />
      <line x1={left} y1={y} x2={right} y2={y} stroke={sea} strokeWidth={1.8} />
    </g>
  );
}

/**
 * The ship twice: from the side on the waves that come from the bow, with the bar of how stiffly it
 * stands at this moment; and from behind, heeled as the model has it.
 */
export function SceneView({ voyage, figures, roll }: { voyage: Voyage; figures: RollFigures; roll: Roll }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.rolling.scene.${key}`, o);
  const lines = [
    w("wave", { s: formatNumber(figures.encounter_s, 1, locale) }),
    w("own", { s: formatNumber(voyage.roll_s, 1, locale) }),
    w("time", { s: formatNumber(Math.floor(roll.t + STEP_S / 2), 0, locale) }),
  ];
  const heel = roll.over ? w("over") : w("heel", { deg: formatNumber(Math.abs(roll.heel) * DEG, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rolling.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FromTheSide voyage={voyage} figures={figures} phase={roll.phase} />
      <StiffnessBar share={figures.swing} phase={roll.phase} />
      {lines.map((line, i) => (
        <text key={i} x={SIDE_VIEW.x} y={244 + 20 * i} fontSize={13} textAnchor="middle" className="fill-current">
          {line}
        </text>
      ))}
      <FromBehind heel={roll.heel} />
      <text x={STERN.x} y={286} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {heel}
      </text>
    </svg>
  );
}

/** The seconds the track shows, and the page keeps. */
export const TRACK_S = 200;
const TRACE = { width: 340, height: 172, left: 32, right: 326, top: 20, base: 140 } as const;

/** The crests that passed amidships between the track's moments. */
function crests(track: readonly Moment[]): number[] {
  const count = (phase: number) => Math.floor((phase + Math.PI) / TURN);
  return track.slice(1).flatMap((now, i) => {
    const before = track[i];
    if (count(now.phase) === count(before.phase)) return [];
    const at = count(now.phase) * TURN - Math.PI;
    return [before.t + ((now.t - before.t) * (at - before.phase)) / (now.phase - before.phase)];
  });
}

/** The heel over the last 200 seconds, a thin line for every crest that passed amidships. */
export function TraceChart({ track }: { track: readonly Moment[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = TRACE;
  const last = track[track.length - 1].t;
  const from = Math.max(0, last - TRACK_S);
  const x = (s: number) => left + ((s - from) / TRACK_S) * (right - left);
  const y = (deg: number) => (top + base) / 2 - (deg / VANISH_DEG) * ((base - top) / 2);
  const seconds = Array.from({ length: 5 }, (_, k) => (Math.ceil(from / 50) + k) * 50).filter(
    (s) => s <= from + TRACK_S,
  );
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.rolling.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-60, -30, 0, 30, 60].map((deg) => (
        <g key={deg}>
          <line x1={left} y1={y(deg)} x2={right} y2={y(deg)} stroke="currentColor" strokeOpacity={deg ? 0.15 : 0.6} />
          <text x={left - 5} y={y(deg) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {`${deg < 0 ? "−" : ""}${Math.abs(deg)}`}
          </text>
        </g>
      ))}
      {crests(track).map((s) => (
        <line key={s} x1={x(s)} y1={top} x2={x(s)} y2={base} stroke={hue(WATER_HUE)} strokeOpacity={0.55} />
      ))}
      <polyline
        points={points(track.map((m) => [x(m.t), y(m.heel * DEG)]))}
        fill="none"
        stroke={hue(HEEL_HUE)}
        strokeWidth={2}
      />
      {seconds.map((s) => (
        <text key={s} x={x(s)} y={base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {s}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {t("experiments.rolling.trace.axis_heel")}
      </text>
      <text x={right} y={base + 27} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.rolling.trace.axis_time")}
      </text>
    </svg>
  );
}

const MAP = { width: 340, height: 206, left: 32, right: 330, top: 20, base: 150 } as const;

/** The edge of the region in which a small roll grows, from the lowest waves that do, a knot apart; it leaves
 *  the map at 15 m on the line of its last two points. */
function region(voyage: Voyage): [number, number][] {
  const edge: [number, number][] = [];
  for (let knots = SPEEDS_KN[0]; knots <= SPEEDS_KN[1]; knots += 1) {
    const needed = neededM({ ...voyage, speed_kn: knots });
    if (needed !== null) edge.push([knots, needed]);
  }
  if (edge.length === 0) return [];
  const most = HEIGHTS_M[1];
  const leaves = ([s, h]: [number, number], [s0, h0]: [number, number]): number => {
    const away = Math.sign(s - s0);
    const reach = h > h0 ? ((most - h) * Math.abs(s - s0)) / (h - h0) : 1;
    return Math.min(SPEEDS_KN[1], Math.max(SPEEDS_KN[0], s + away * Math.min(1, reach)));
  };
  const [first, last] = [edge[0], edge[edge.length - 1]];
  const start = edge.length > 1 ? leaves(first, edge[1]) : first[0];
  const end = edge.length > 1 ? leaves(last, edge[edge.length - 2]) : last[0];
  return [[start, most], ...edge, [end, most]];
}

/** Speed against the waves' height: coloured where a small roll grows, the dot where the ship is now. */
export function NeededMap({ voyage }: { voyage: Voyage }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { heading_deg, wave_s, roll_s, damping } = voyage;
  const grows = useMemo(
    () => region({ speed_kn: 0, heading_deg, wave_s, wave_m: 0, roll_s, damping }),
    [heading_deg, wave_s, roll_s, damping],
  );
  const { left, right, top, base } = MAP;
  const x = (knots: number) => left + (knots / SPEEDS_KN[1]) * (right - left);
  const y = (m: number) => base - (m / HEIGHTS_M[1]) * (base - top);
  const edge = points(grows.map(([knots, m]) => [x(knots), y(m)]));
  const w = (key: string) => t(`experiments.rolling.map.${key}`);
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.rolling.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 5, 10, 15].map((m) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={m ? 0.15 : 1} />
          <text x={left - 5} y={y(m) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {m}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20, 25].map((knots) => (
        <text key={knots} x={x(knots)} y={base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {knots}
        </text>
      ))}
      {grows.length > 0 && (
        <g>
          <polygon points={edge} fill={hue(HEEL_HUE)} fillOpacity={0.3} />
          <polyline points={edge} fill="none" stroke={hue(HEEL_HUE)} strokeWidth={1.8} />
        </g>
      )}
      <circle cx={x(voyage.speed_kn)} cy={y(voyage.wave_m)} r={5} fill="currentColor" />
      <text x={4} y={12} fontSize={10} className="fill-current">
        {w("axis_height")}
      </text>
      <text x={right} y={base + 27} fontSize={10} textAnchor="end" className="fill-current">
        {w("axis_speed")}
      </text>
      <rect x={left} y={190} width={12} height={10} fill={hue(HEEL_HUE)} fillOpacity={0.3} stroke={hue(HEEL_HUE)} />
      <text x={left + 17} y={199} fontSize={10} className="fill-current">
        {w("grows")}
      </text>
      <circle cx={232} cy={195} r={4} fill="currentColor" />
      <text x={241} y={199} fontSize={10} className="fill-current">
        {w("now")}
      </text>
    </svg>
  );
}

const BEAT = { width: 340, height: 216, left: 12, right: 328, heel: 62, stiff: 158, reach: 34, base: 198 } as const;
/** A little after the start the roll has found its beat with the waves and is still small. */
const SETTLED_STEPS = Math.round(60 / STEP_S);

/** One roll of the ship the page starts with, from one turning point on, step by step. */
function oneRoll(): Roll[] {
  let roll = advance(START, FIRST, SETTLED_STEPS);
  let next = advance(START, roll, 1);
  while (next.rate * roll.rate > 0) [roll, next] = [next, advance(START, next, 1)];
  const taken = [next];
  while (next.phase - taken[0].phase < 2 * TURN) {
    next = advance(START, next, 2);
    taken.push(next);
  }
  return taken;
}

/** One roll and its two waves: above the heel, below how stiffly the ship stands, shaded where it falls back. */
export function BeatChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const taken = useMemo(() => oneRoll(), []);
  const { left, right, heel, stiff, reach, base } = BEAT;
  const span = taken[taken.length - 1].t - taken[0].t;
  const x = (roll: Roll) => left + ((roll.t - taken[0].t) / span) * (right - left);
  const most = Math.max(...taken.map((roll) => Math.abs(roll.heel)));
  // Falling back or swinging out: a new stretch wherever that changes.
  const back = (roll: Roll) => roll.heel * roll.rate <= 0;
  const edges = taken.filter((roll, i) => i === 0 || back(roll) !== back(taken[i - 1]));
  const stretches = edges
    .map((roll, i) => ({ from: x(roll), to: i + 1 < edges.length ? x(edges[i + 1]) : right, back: back(roll) }))
    .filter((stretch) => stretch.to - stretch.from > 20);
  const w = (key: string) => t(`experiments.rolling.beat.${key}`);
  return (
    <svg
      viewBox={`0 0 ${BEAT.width} ${BEAT.height}`}
      role="img"
      aria-label={t("experiments.rolling.view_beat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {stretches.map((stretch) => (
        <g key={stretch.from}>
          {stretch.back && (
            <rect
              x={stretch.from}
              y={18}
              width={stretch.to - stretch.from}
              height={base - 18}
              fill={hue(STIFF_HUE)}
              fillOpacity={0.15}
            />
          )}
          <text
            x={(stretch.from + stretch.to) / 2}
            y={base + 13}
            fontSize={10}
            textAnchor="middle"
            className="fill-current"
          >
            {w(stretch.back ? "back" : "out")}
          </text>
        </g>
      ))}
      {[heel, stiff].map((y) => (
        <line key={y} x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeOpacity={0.4} />
      ))}
      <polyline
        points={points(taken.map((roll) => [x(roll), heel - (reach * roll.heel) / most]))}
        fill="none"
        stroke={hue(HEEL_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={points(taken.map((roll) => [x(roll), stiff - reach * Math.cos(roll.phase)]))}
        fill="none"
        stroke={hue(STIFF_HUE)}
        strokeWidth={2}
      />
      <text x={left} y={12} fontSize={10} className="fill-current">
        {w("heel")}
      </text>
      <text x={left} y={113} fontSize={10} className="fill-current">
        {w("stiff")}
      </text>
    </svg>
  );
}
