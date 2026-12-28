/**
 * The drawings of the paper plane and its nose weight: `SceneView`, `WingView`, `TrickView`.
 *
 * The page (`paperplane-page.tsx`) holds the state and the play, `paperplane-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/paperplane.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { air, HAND_M, massAhead, STALL_DEG, type Moment, type PlaneFigures } from "./simulate/paperplane";
import { STAGE, VIEW_FRAME } from "./stage";

const PLANE_HUE = 1;
const LIFT_HUE = 2;
const MASS_HUE = 4;

/** The scene in its own units; the ground's line, and the way it always shows, m: farther only where a path goes farther. */
const SCENE = { width: 640, height: 266, side: 10, ground: 226 };
const SHOWN_M = { from: -0.9, to: 8.9 };
/** Room kept beside the farthest path, m. */
const ROOM_M = 0.3;
/** The sheet from its side in the scene, drawn many times too large, and its earlier places; one of these every so many steps. */
const SHEET = { now: 36, before: 20, every: 100 };
/** One point of a path every so many steps. */
const PATH_EVERY = 10;

/** A path's points up to step `last`, that step included. */
function pointsOf(way: readonly Moment[], last: number, x: (m: number) => number, y: (m: number) => number): string {
  return way
    .filter((_, i) => i <= last && (i % PATH_EVERY === 0 || i === last))
    .map((m) => `${x(m.x).toFixed(1)},${y(m.y).toFixed(1)}`)
    .join(" ");
}

/** The sheet from its side, `long` units, turned about its centre of mass; the clip a dot on its front edge. */
function Sheet({
  at,
  massAt,
  clipG,
  long,
}: {
  at: readonly [number, number, number];
  massAt: number;
  clipG: number;
  long: number;
}) {
  const hue = useChartHue();
  const [x, y, pitch] = at;
  const front = (0.5 - massAt) * long;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-pitch).toFixed(2)})`}>
      <line x1={front - long} x2={front} y1={0} y2={0} stroke={hue(PLANE_HUE)} strokeWidth={4} strokeLinecap="round" />
      {clipG > 0 && <circle cx={front} cy={0} r={2.5 + 3 * Math.sqrt(clipG)} fill={hue(MASS_HUE)} />}
    </g>
  );
}

/** The ground with a tick every metre and a number every second one, and who throws: 1.7 m tall, an arm up to the hand's height. */
function Ground({ from, to, x, scale }: { from: number; to: number; x: (m: number) => number; scale: number }) {
  const locale = useLocale();
  const { ground, side, width } = SCENE;
  const metres = Array.from({ length: Math.floor(to) - Math.ceil(from) + 1 }, (_, i) => Math.ceil(from) + i);
  const up = (m: number) => ground - m * scale;
  const body = x(-0.35);
  return (
    <g stroke="currentColor">
      <line x1={side} x2={width - side} y1={ground} y2={ground} />
      {metres.map((m) => (
        <g key={m}>
          <line x1={x(m)} x2={x(m)} y1={ground} y2={ground + 6} />
          {m % 2 === 0 && (
            <text x={x(m)} y={ground + 26} fontSize={17} textAnchor="middle" stroke="none" className="fill-current">
              {`${formatNumber(m, 0, locale)}\u00a0m`}
            </text>
          )}
        </g>
      ))}
      <g strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" fill="none">
        <path d={`M${body},${up(1.42)} V${up(0.8)} L${x(-0.5)},${ground} M${body},${up(0.8)} L${x(-0.2)},${ground}`} />
        <path d={`M${body},${up(1.35)} L${x(-0.12)},${up(1.55)} L${x(-0.06)},${up(HAND_M - 0.06)}`} />
        <circle cx={body} cy={up(1.56)} r={0.13 * scale} />
      </g>
    </g>
  );
}

/**
 * The flight from the side, to scale but for the sheet: the way so far, the sheet every fifth of a second and now, the clip a dot on its
 * front edge, and dashed the throws before this one.
 */
export function SceneView({
  way,
  step,
  clipG,
  earlier,
}: {
  way: readonly Moment[];
  step: number;
  clipG: number;
  earlier: readonly (readonly Moment[])[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, side, ground } = SCENE;
  const ends = [way, ...earlier].flatMap((one) => one.map((m) => m.x));
  const from = ends.reduce((lo, m) => Math.min(lo, m - ROOM_M), SHOWN_M.from);
  const to = ends.reduce((hi, m) => Math.max(hi, m + ROOM_M), SHOWN_M.to);
  const scale = (width - 2 * side) / (to - from);
  const x = (m: number) => side + (m - from) * scale;
  const y = (m: number) => ground - m * scale;
  const now = way[step];
  const massAt = massAhead(clipG);
  const strobe = way.filter((_, i) => i < step && i % SHEET.every === 0);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.paperplane.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground from={from} to={to} x={x} scale={scale} />
      {earlier.map((one, i) => (
        <polyline
          key={i}
          points={pointsOf(one, one.length - 1, x, y)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeWidth={1.5}
          strokeDasharray="5 5"
        />
      ))}
      <polyline
        points={pointsOf(way, step, x, y)}
        fill="none"
        stroke={hue(PLANE_HUE)}
        strokeOpacity={0.6}
        strokeWidth={1.5}
      />
      <g opacity={0.45}>
        {strobe.map((m) => (
          <Sheet key={m.t} at={[x(m.x), y(m.y), m.pitch_deg]} massAt={massAt} clipG={0} long={SHEET.before} />
        ))}
      </g>
      <Sheet at={[x(now.x), y(now.y), now.pitch_deg]} massAt={massAt} clipG={clipG} long={SHEET.now} />
    </svg>
  );
}

/** The sheet held still, in its own units: its front edge at the right, the dial of the wind beside it. */
const WING = { width: 360, height: 184, front: 215, chord: 180, sheet: 92, arrow: 42, dial: 298, radius: 36 };
/** Under this angle the air presses on neither side: no arrow. */
const FLAT_DEG = 0.3;

/** The air's push, from the centre of lift up or down. */
function Push({ x, up }: { x: number; up: boolean }) {
  const hue = useChartHue();
  const way = up ? -1 : 1;
  const tip = WING.sheet + way * WING.arrow;
  return (
    <g stroke={hue(LIFT_HUE)} strokeWidth={3} fill="none">
      <line x1={x} x2={x} y1={WING.sheet} y2={tip} />
      <path d={`M${x - 6},${tip - way * 9} L${x},${tip} L${x + 6},${tip - way * 9}`} />
    </g>
  );
}

/** Where the air comes from, against the sheet's own direction, dashed. */
function WindDial({ windDeg }: { windDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dial, sheet, radius } = WING;
  return (
    <g>
      <text x={dial} y={sheet - radius - 12} fontSize={13} textAnchor="middle" className="fill-current">
        {/* `|| 0`: a hair under naught would read −0.0. */}
        {`${formatNumber(Math.round(10 * windDeg) / 10 || 0, 1, locale)}°`}
      </text>
      <circle cx={dial} cy={sheet} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <line x1={dial - radius} x2={dial + radius} y1={sheet} y2={sheet} stroke="currentColor" strokeDasharray="3 4" />
      <g
        transform={`rotate(${windDeg.toFixed(2)} ${dial} ${sheet})`}
        stroke={hue(PLANE_HUE)}
        strokeWidth={3}
        fill="none"
      >
        <line x1={dial + radius} x2={dial - radius + 8} y1={sheet} y2={sheet} />
        <path
          d={`M${dial - radius + 17},${sheet - 6} L${dial - radius + 8},${sheet} L${dial - radius + 17},${sheet + 6}`}
        />
      </g>
      <text x={dial} y={sheet + radius + 20} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.paperplane.wing.wind")}
      </text>
    </g>
  );
}

/**
 * The sheet held still, its front edge at the right: above it where the lift acts now, below it the centre of mass, and beside it the
 * direction the air comes from. The lift's arrow says where and to which side, not how strongly.
 */
export function WingView({ now, shown, clipG }: { now: Moment; shown: PlaneFigures; clipG: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, front, chord, sheet } = WING;
  const place = (ahead: number) => front - (0.5 - ahead) * chord;
  const lift = place(now.lift_at);
  const mass = place(shown.mass_at);
  const pressed = Math.abs(now.wind_deg) > FLAT_DEG && Math.abs(now.wind_deg) < 180 - FLAT_DEG;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.paperplane.view_wing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={front - chord}
        x2={front}
        y1={sheet}
        y2={sheet}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {clipG > 0 && (
        <circle cx={front} cy={sheet} r={4 + 6 * Math.sqrt(clipG)} fill={hue(MASS_HUE)} fillOpacity={0.55} />
      )}
      <line x1={lift} x2={lift} y1={34} y2={sheet - 8} stroke={hue(LIFT_HUE)} strokeDasharray="3 3" />
      {pressed && <Push x={lift} up={now.wind_deg > 0} />}
      <circle cx={lift} cy={sheet} r={6} fill={hue(LIFT_HUE)} />
      <text x={lift} y={28} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.paperplane.wing.lift")}
      </text>
      <path d={`M${mass},${sheet + 5} l8,14 h-16 z`} fill={hue(MASS_HUE)} />
      <line x1={mass} x2={mass} y1={sheet + 19} y2={sheet + 58} stroke={hue(MASS_HUE)} strokeDasharray="3 3" />
      <text x={mass} y={sheet + 74} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.paperplane.wing.mass")}
      </text>
      <WindDial windDeg={now.wind_deg} />
    </svg>
  );
}

/** The trick's chart: the angle of the wind, 0 to 30°, and the place behind the front edge in per cent of the sheet's depth, downwards. */
const CHART = { width: 340, height: 226, left: 38, right: 328, top: 24, base: 186, most: 30, from: 10, to: 55 };
const CLIPS_G = [0, 0.5, 1];
const BEHIND = [10, 20, 30, 40, 50];
const ANGLES = [0, 10, 20, 30];

/**
 * Where the lift acts over the angle of the wind, and, level, the centre of mass without a clip, with half a gram and with a whole one:
 * where the two meet, the sheet is in balance. Dotted the angle at which the flow tears off.
 */
export function TrickView({ balanceDeg }: { balanceDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.paperplane.trick.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { left, right, top, base } = CHART;
  const x = (deg: number) => left + (deg / CHART.most) * (right - left);
  const y = (ahead: number) => top + ((100 * (0.5 - ahead) - CHART.from) / (CHART.to - CHART.from)) * (base - top);
  const curve = Array.from({ length: 2 * CHART.most + 1 }, (_, i) => i / 2)
    .map((deg) => `${x(deg).toFixed(1)},${y(air((deg * Math.PI) / 180)[2]).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.paperplane.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {BEHIND.map((share) => (
          <text key={share} x={left - 5} y={y(0.5 - share / 100) + 4} textAnchor="end">
            {n(share, 0)}
          </text>
        ))}
        {ANGLES.map((deg) => (
          <text key={deg} x={x(deg)} y={base + 14} textAnchor="middle">{`${n(deg, 0)}°`}</text>
        ))}
        <text x={6} y={14}>
          {c("axis_place")}
        </text>
        <text x={right} y={base + 32} textAnchor="end">
          {c("axis_wind")}
        </text>
      </g>
      <line
        x1={x(STALL_DEG)}
        x2={x(STALL_DEG)}
        y1={top}
        y2={base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="1 4"
      />
      {CLIPS_G.map((clip) => (
        <g key={clip}>
          <line
            x1={left}
            x2={right}
            y1={y(massAhead(clip))}
            y2={y(massAhead(clip))}
            stroke={hue(MASS_HUE)}
            strokeWidth={1.8}
          />
          <text x={right - 2} y={y(massAhead(clip)) - 5} fontSize={11} textAnchor="end" className="fill-current">
            {clip === 0 ? c("without") : `${n(clip, 1)}\u00a0g`}
          </text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={hue(LIFT_HUE)} strokeWidth={2.4} />
      <text x={x(STALL_DEG) + 8} y={y(0.13) + 24} fontSize={11} className="fill-current">
        {c("lift")}
      </text>
      <circle cx={x(balanceDeg)} cy={y(massAhead(CLIPS_G[1]))} r={4.5} fill={hue(LIFT_HUE)} />
      <text x={x(balanceDeg) + 7} y={y(massAhead(CLIPS_G[1])) - 6} fontSize={11} className="fill-current">
        {`${n(balanceDeg, 1)}°`}
      </text>
    </svg>
  );
}
