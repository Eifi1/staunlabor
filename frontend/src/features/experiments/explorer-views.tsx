/**
 * The drawings of the satellite that lay down: `SceneView`, `TiltChart`,
 * `TrickView`, and how a stretch of time is written (`timeText`).
 *
 * `explorer-page.tsx` holds the state and the play, `explorer-sections.tsx` the
 * text below it. Tilt and energy are the port's (`simulate/explorer.ts`); how
 * fast the body is drawn turning is the drawing's own, and its caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { energyShare, ratio, SEEN_DEG, tiltDeg, type ExplorerFigures, type Setup } from "./simulate/explorer";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 2;
const NOSE_HUE = 4;
const TILT_HUE = 0;
const ENERGY_HUE = 1;

type Vector = readonly [number, number, number];

/** Minutes up to two hours, hours up to two days, then days. */
export function timeText(minutes: number, locale: string): string {
  if (minutes < 120) return `${formatNumber(minutes, 0, locale)} min`;
  if (minutes < 2880) return `${formatNumber(minutes / 60, 1, locale)} h`;
  return `${formatNumber(minutes / 1440, 1, locale)} d`;
}

/** The scene in its own units: the body's middle, half its longest diagonal, the energy's bar at the right. */
const SCENE = { width: 360, height: 280, cx: 150, cy: 152, reach: 104 };
const BAR = { x: 316, top: 52, bottom: 252, wide: 18 };
/** The angular momentum's arrow, past the body at both ends. */
const ARROW = { top: 34, bottom: 270 };
/** The camera looks down on the scene by this much. */
const PITCH = (16 * Math.PI) / 180;
/** Flat sides that stand for the round one, light and dark in turn, and the seconds of a drawn round and turn. */
const SIDES = 16;
const ROUND_S = 6;
const TURN_S = 1.6;
/** Whips are drawn where the leak is as quick as Explorer I's, not a day's. */
const WHIPS_MIN = 600;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (u: Vector, v: Vector, a: number): Vector => [
  u[0] * Math.cos(a) + v[0] * Math.sin(a),
  u[1] * Math.cos(a) + v[1] * Math.sin(a),
  u[2] * Math.cos(a) + v[2] * Math.sin(a),
];
/** How far the drawn body has gone round the angular momentum and turned about its length, radians. */
export interface Turning {
  round: number;
  turn: number;
}

/** `dt` seconds on: about its length the body turns by cos θ·(1/I_a − 1/I_t), the other way round for a flat
 *  one. Added up, not worked out from the clock: the tilt changes as it turns. */
export function turnedOn(before: Turning, shown: ExplorerFigures, dt: number): Turning {
  const sense = shown.ratio >= 1 ? 1 : -1;
  const share = sense * Math.cos((shown.tilt_deg * Math.PI) / 180);
  return {
    round: before.round + (2 * Math.PI * dt) / ROUND_S,
    turn: before.turn + (2 * Math.PI * share * dt) / TURN_S,
  };
}

/** Towards the reader; the angular momentum points up, along the second axis. */
const EYE: Vector = [0, Math.sin(PITCH), Math.cos(PITCH)];
/** A point of space on the drawing. */
const place = (p: Vector) => [SCENE.cx + p[0], SCENE.cy - (p[1] * Math.cos(PITCH) - p[2] * Math.sin(PITCH))] as const;
const path = (points: readonly Vector[]) =>
  points
    .map((p) =>
      place(p)
        .map((c) => c.toFixed(1))
        .join(","),
    )
    .join(" ");

/** The body's length and the two directions across it, tilted, gone round by `round` and turned by `turn`. */
function frameOf(tilt: number, round: number, turn: number): [Vector, Vector, Vector] {
  const along: Vector = [Math.sin(tilt) * Math.sin(round), Math.cos(tilt), Math.sin(tilt) * Math.cos(round)];
  const out: Vector = [Math.cos(tilt) * Math.sin(round), -Math.sin(tilt), Math.cos(tilt) * Math.cos(round)];
  const side: Vector = [Math.cos(round), 0, -Math.sin(round)];
  return [along, mix(out, side, turn), mix(out, side, turn + Math.PI / 2)];
}

/** The cylinder: the sides and the end that face the reader, stripes along it, one end coloured. */
function Body({ slender, frame }: { slender: number; frame: [Vector, Vector, Vector] }) {
  const hue = useChartHue();
  const [along, u, v] = frame;
  const r = SCENE.reach / Math.hypot(1, slender);
  const half = r * slender;
  const rim = (end: number, a: number): Vector => {
    const w = mix(u, v, a);
    return [r * w[0] + end * half * along[0], r * w[1] + end * half * along[1], r * w[2] + end * half * along[2]];
  };
  const step = (2 * Math.PI) / SIDES;
  const sides = Array.from({ length: SIDES }, (_, k) => k).filter((k) => dot(mix(u, v, (k + 0.5) * step), EYE) > 0);
  const end = dot(along, EYE) > 0 ? 1 : -1;
  const rimOf = (at: number) => path(Array.from({ length: SIDES }, (_, k) => rim(at, k * step)));
  const face = rimOf(end);
  const nose = <polygon points={rimOf(1)} fill="none" stroke={hue(NOSE_HUE)} strokeWidth={2.5} />;
  return (
    <g strokeLinejoin="round">
      {/* The coloured end turned away: its rim behind the body, showing past its edge. */}
      {end < 0 && nose}
      {sides.map((k) => (
        <polygon
          key={k}
          points={path([rim(1, k * step), rim(1, (k + 1) * step), rim(-1, (k + 1) * step), rim(-1, k * step)])}
          fill={k % 4 < 2 ? hue(BODY_HUE) : "var(--bg-surface-2)"}
          stroke={hue(BODY_HUE)}
          strokeWidth={0.8}
        />
      ))}
      <polygon points={face} fill={end > 0 ? hue(NOSE_HUE) : "var(--bg-surface-2)"} stroke={hue(BODY_HUE)} />
      {/* The plain end, pale, so that a flat body is no empty hoop. */}
      {end < 0 && <polygon points={face} fill={hue(BODY_HUE)} fillOpacity={0.35} />}
      {end > 0 && nose}
    </g>
  );
}

/** Four thin whips out of the body's middle. */
function Whips({ frame }: { frame: [Vector, Vector, Vector] }) {
  const [, u, v] = frame;
  return (
    <g stroke="currentColor" strokeWidth={1} strokeOpacity={0.7}>
      {[0, 1, 2, 3].map((k) => {
        const w = mix(u, v, (k * Math.PI) / 2);
        const [x, y] = place([46 * w[0], 46 * w[1], 46 * w[2]]);
        return <line key={k} x1={SCENE.cx} y1={SCENE.cy} x2={x} y2={y} />;
      })}
    </g>
  );
}

/** What is left of the energy, as a bar that empties, with its end marked. */
function EnergyBar({ shown }: { shown: ExplorerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (share: number) => BAR.bottom - share * (BAR.bottom - BAR.top);
  const middle = BAR.x + BAR.wide / 2;
  const share = 100 * shown.energy_left;
  return (
    <g>
      <text x={middle} y={24} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.explorer.scene.energy")}
      </text>
      <text x={middle} y={42} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${formatNumber(share, share < 10 ? 1 : 0, locale)} %`}
      </text>
      <rect
        x={BAR.x}
        y={y(shown.energy_left)}
        width={BAR.wide}
        height={BAR.bottom - y(shown.energy_left)}
        fill={hue(ENERGY_HUE)}
      />
      <rect
        x={BAR.x}
        y={BAR.top}
        width={BAR.wide}
        height={BAR.bottom - BAR.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <line
        x1={BAR.x - 6}
        y1={y(shown.energy_end)}
        x2={BAR.x + BAR.wide + 6}
        y2={y(shown.energy_end)}
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * The body in space, seen from a little above: the angular momentum, which stands
 * still, dashed; the ring the coloured end runs on; the body, tilted as the port
 * has it, going round and turning about its length at a pace of the drawing's own;
 * at the right the energy left.
 */
export function SceneView({ setup, shown, turning }: { setup: Setup; shown: ExplorerFigures; turning: Turning }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tilt = (shown.tilt_deg * Math.PI) / 180;
  const frame = frameOf(tilt, turning.round, turning.turn);
  const half = (SCENE.reach * setup.slender) / Math.hypot(1, setup.slender);
  const ring = Array.from({ length: 49 }, (_, k): Vector => {
    const a = (k * Math.PI) / 24;
    return [half * Math.sin(tilt) * Math.sin(a), half * Math.cos(tilt), half * Math.sin(tilt) * Math.cos(a)];
  });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.explorer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" fill="none">
        <line x1={SCENE.cx} y1={ARROW.bottom} x2={SCENE.cx} y2={ARROW.top} strokeWidth={1.5} strokeDasharray="6 4" />
        <path d={`M${SCENE.cx - 5},${ARROW.top + 9} L${SCENE.cx},${ARROW.top} L${SCENE.cx + 5},${ARROW.top + 9}`} />
        <polyline points={path(ring)} stroke={hue(NOSE_HUE)} strokeWidth={1.5} strokeDasharray="3 3" />
      </g>
      {setup.slender > 3 && setup.doubles_min < WHIPS_MIN && <Whips frame={frame} />}
      <Body slender={setup.slender} frame={frame} />
      <text x={SCENE.cx} y={24} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.explorer.scene.momentum")}
      </text>
      <text x={8} y={24} fontSize={16} fontWeight={700} className="fill-current">
        {`${formatNumber(shown.tilt_deg, shown.tilt_deg < 10 ? 1 : 0, locale)}°`}
      </text>
      <text x={8} y={272} fontSize={13} className="fill-current">
        {timeText(setup.minutes, locale)}
      </text>
      <EnergyBar shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 284, base: 146, top: 26 };
const POINTS = 120;

/** The tilt (solid, 0 to 90°) and the energy left (dashed, 0 to 100 %) over the whole run, the moment now on both,
 *  and the 60° at which Explorer I was seen. */
export function TiltChart({ setup, shown }: { setup: Setup; shown: ExplorerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = shown.span_min;
  const x = (minutes: number) => CHART.left + (minutes / span) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const first = energyShare(shown.ratio, setup.tilt_deg);
  const rows = Array.from({ length: POINTS + 1 }, (_, k) => {
    const minutes = (k * span) / POINTS;
    const tilt = tiltDeg(setup, minutes);
    return { minutes, tilt: tilt / 90, energy: energyShare(shown.ratio, tilt) / first };
  });
  const line = (key: "tilt" | "energy") => rows.map((r) => `${x(r.minutes).toFixed(1)},${y(r[key]).toFixed(1)}`);
  const now = x(Math.min(setup.minutes, span));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.explorer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.right} y1={CHART.top} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(SEEN_DEG / 90)}
        x2={CHART.right}
        y2={y(SEEN_DEG / 90)}
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      <polyline points={line("tilt").join(" ")} fill="none" stroke={hue(TILT_HUE)} strokeWidth={2} />
      <polyline
        points={line("energy").join(" ")}
        fill="none"
        stroke={hue(ENERGY_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <circle cx={now} cy={y(shown.tilt_deg / 90)} r={4.5} fill={hue(TILT_HUE)} />
      <circle cx={now} cy={y(shown.energy_left)} r={4.5} fill={hue(ENERGY_HUE)} />
      <g fontSize={10}>
        <text x={4} y={12} fill={hue(TILT_HUE)}>
          {t("experiments.explorer.scene.tilt")}
        </text>
        <text x={CHART.width - 4} y={12} textAnchor="end" fill={hue(ENERGY_HUE)}>
          {t("experiments.explorer.scene.energy")}
        </text>
        {[0, SEEN_DEG, 90].map((deg) => (
          <text key={deg} x={CHART.left - 4} y={y(deg / 90) + 3} textAnchor="end" className="fill-current">
            {`${deg}°`}
          </text>
        ))}
        {[0, 1].map((share) => (
          <text key={share} x={CHART.right + 4} y={y(share) + 3} className="fill-current">
            {`${100 * share} %`}
          </text>
        ))}
        <text x={CHART.left} y={CHART.height - 12} className="fill-current">
          0
        </text>
        <text x={CHART.right} y={CHART.height - 12} textAnchor="end" className="fill-current">
          {timeText(span, locale)}
        </text>
      </g>
    </svg>
  );
}

/** One landscape of the trick's drawing: its left edge, width, summit and foot, and the ball's start in degrees. */
const LAND = { width: 320, height: 190, wide: 136, top: 44, foot: 128 };
const LANDS = [
  { key: "rod", left: 14, slender: 10.57, ball: 14, way: 1 },
  { key: "can", left: 170, slender: 0.5, ball: 66, way: -1 },
] as const;

/**
 * The energy at every tilt, with the angular momentum kept, from upright through
 * lying to upside down: for the satellite two summits and a valley between them,
 * for a flat can a hill between two valleys. A ball rolls downhill, as the leak
 * takes the energy.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.explorer.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${LAND.width} ${LAND.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.explorer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LANDS.map(({ key, left, slender, ball, way }) => {
        const lam = ratio(slender);
        const most = Math.max(1, 1 / lam);
        const at = (deg: number) =>
          [
            left + (deg / 180) * LAND.wide,
            LAND.foot - (energyShare(lam, deg) / most) * (LAND.foot - LAND.top),
          ] as const;
        const points = Array.from({ length: 61 }, (_, k) =>
          at(3 * k)
            .map((c) => c.toFixed(1))
            .join(","),
        ).join(" ");
        const [bx, by] = at(ball);
        const [ex, ey] = at(ball + 26 * way);
        const lying = key === "rod";
        return (
          <g key={key}>
            <text
              x={left + LAND.wide / 2}
              y={16}
              fontSize={11}
              fontWeight={700}
              textAnchor="middle"
              className="fill-current"
            >
              {s(key)}
            </text>
            <line
              x1={left}
              y1={LAND.foot}
              x2={left + LAND.wide}
              y2={LAND.foot}
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <polyline points={points} fill="none" stroke={hue(ENERGY_HUE)} strokeWidth={2.5} />
            <line
              x1={bx + 8 * way}
              y1={by - 6}
              x2={ex + 8 * way}
              y2={ey - 8}
              stroke="currentColor"
              strokeWidth={1.5}
              markerEnd="url(#explorer-head)"
            />
            <circle cx={bx} cy={by - 6} r={6} fill={hue(NOSE_HUE)} />
            {[0, 90, 180].map((deg) => (
              <text
                key={deg}
                x={at(deg)[0]}
                y={LAND.foot + 14}
                fontSize={9}
                textAnchor={deg === 0 ? "start" : deg === 90 ? "middle" : "end"}
                className="fill-current"
              >
                {`${deg}°`}
              </text>
            ))}
            <text
              x={left + LAND.wide / 2}
              y={LAND.foot + 34}
              fontSize={10}
              textAnchor="middle"
              className="fill-current"
            >
              {s(lying ? "ends_lying" : "ends_upright")}
            </text>
          </g>
        );
      })}
      <defs>
        <marker id="explorer-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={6} markerHeight={6} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <text x={LAND.width / 2} y={LAND.height - 6} fontSize={10} textAnchor="middle" className="fill-current">
        {s("axis")}
      </text>
    </svg>
  );
}
