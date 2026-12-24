/**
 * The drawings of the page of equal areas: `OrbitView`, `PaceChart`, `TrickView`.
 *
 * Apart from `areas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `areas-sections.tsx` the text below it, and this file the drawings.
 * Every place, speed and area is the port's (`simulate/areas.ts`). The path is to scale; only the
 * sun and the body are drawn too large, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, kicked, sweep, YEAR_D, type Orbit, type OrbitFigures, type Point } from "./simulate/areas";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the pieces, one and the next, of the sun and of the speed. */
const PIECE_HUES = [2, 4] as const;
const SUN_HUE = 1;
const SPEED_HUE = 0;

/** The path's drawing: the ellipse's middle, the most half its axes may take, the feet's two lines. */
const SCENE = { width: 564, height: 306, cx: 282, cy: 130, long: 256, wide: 118, title: 278, foot: 298 };
/** The middles of the three feet: farthest on the left, as in the drawing, now, nearest. */
const FEET = [94, 282, 470] as const;
/** The body, too large to be seen at all. */
const BODY_R = 5;
/** The speed's arrow at its longest, and the shortest that still gets a head. */
const ARROW = { long: 38, least: 9 };
/** The earth's path as a scale is drawn while its radius lies between these. */
const EARTH_SCALE = [7, 60] as const;
/** Places on the outline of one piece. */
const OUTLINE = 48;

const pointsOf = (places: readonly Point[]) => places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Distances and speeds with three figures or so: 0.59, 35.3. */
const digitsOf = (value: number) => (value < 10 ? 2 : 1);

/** A lap is told in years from three of them on, else in days. */
export const inYears = (lapD: number) => lapD >= 3 * YEAR_D;

/** One of the three pairs of figures under the path: how far from the sun, how fast. */
function Foot({ x, title, au, speed }: { x: number; title: string; au: number; speed: number }) {
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, digitsOf(value), locale);
  return (
    <>
      <text x={x} y={SCENE.title} fontSize={14} textAnchor="middle" className="fill-current">
        {title}
      </text>
      <text x={x} y={SCENE.foot} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${n(au)} au · ${n(speed)} km/s`}
      </text>
    </>
  );
}

/** The body's speed as an arrow along the path from the body's rim, as long as it is fast; too slow for a head, a stroke. */
function SpeedArrow({ at, dx, dy, hue }: { at: Point; dx: number; dy: number; hue: string }) {
  const long = Math.hypot(dx, dy);
  const [ux, uy] = [dx / long, dy / long];
  const [x, y] = [at[0] + BODY_R * ux, at[1] + BODY_R * uy];
  const headed = long >= ARROW.least;
  const [bx, by] = headed ? [x + dx - 8 * ux, y + dy - 8 * uy] : [x + dx, y + dy];
  return (
    <g stroke={hue} fill={hue}>
      <line x1={x} y1={y} x2={bx} y2={by} strokeWidth={2.5} />
      {headed && (
        <polygon
          points={pointsOf([
            [x + dx, y + dy],
            [bx + 4 * uy, by - 4 * ux],
            [bx - 4 * uy, by + 4 * ux],
          ])}
          stroke="none"
        />
      )}
    </g>
  );
}

/**
 * The path with the sun in its focus, cut into pieces of equal time; the line from the sun to the
 * body sweeps one after the other. `share` is the moment, 0 to 1 of the lap from the nearest point.
 */
export function OrbitView({ orbit, shown, share }: { orbit: Orbit; shown: OrbitFigures; share: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { a_au, e, parts } = orbit;
  const scale = Math.min(SCENE.long, SCENE.wide / Math.sqrt(1 - e * e)) / a_au;
  const sunX = SCENE.cx + scale * a_au * e;
  const place = ([x, y]: Point): Point => [sunX + scale * x, SCENE.cy - scale * y];
  const sun: Point = [sunX, SCENE.cy];
  const pieces = useMemo(
    () => Array.from({ length: parts }, (_, k) => sweep({ a_au, e, parts }, k / parts, (k + 1) / parts, OUTLINE)),
    [a_au, e, parts],
  );
  const now = at(orbit, share);
  const [x, y] = place([now.x_au, now.y_au]);
  const current = Math.min(parts - 1, Math.floor(share * parts));
  const swept = sweep(orbit, current / parts, Math.max(share, current / parts), OUTLINE);
  const pace = ARROW.long / shown.near_km_s;
  const f = (key: string) => t(`experiments.areas.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.areas.view_orbit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {pieces.map((outline, k) => (
        <polygon
          key={k}
          points={pointsOf([sun, ...outline.map(place)])}
          fill={hue(PIECE_HUES[k % 2])}
          fillOpacity={k < current ? 0.7 : 0.16}
          stroke="currentColor"
          strokeOpacity={0.55}
          strokeWidth={0.75}
          strokeLinejoin="round"
        />
      ))}
      <polygon
        points={pointsOf([sun, ...swept.map(place)])}
        fill={hue(PIECE_HUES[current % 2])}
        fillOpacity={0.7}
        stroke="none"
      />
      {scale >= EARTH_SCALE[0] && scale <= EARTH_SCALE[1] && (
        <circle cx={sunX} cy={SCENE.cy} r={scale} fill="none" stroke="currentColor" strokeDasharray="3 3" />
      )}
      <line x1={sunX} y1={SCENE.cy} x2={x} y2={y} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={sunX} cy={SCENE.cy} r={5} fill={hue(SUN_HUE)} stroke="var(--bg-surface)" strokeWidth={1} />
      <SpeedArrow at={[x, y]} dx={pace * now.vx_km_s} dy={-pace * now.vy_km_s} hue={hue(SPEED_HUE)} />
      <circle cx={x} cy={y} r={BODY_R} fill="currentColor" stroke="var(--bg-surface)" strokeWidth={1.5} />
      <Foot x={FEET[0]} title={f("far")} au={shown.far_au} speed={shown.far_km_s} />
      <Foot x={FEET[1]} title={f("now")} au={now.r_au} speed={now.speed_km_s} />
      <Foot x={FEET[2]} title={f("near")} au={shown.near_au} speed={shown.near_km_s} />
    </svg>
  );
}

/** The speed over the lap: the plot's edges in the drawing's units. */
const CHART = { width: 560, height: 250, left: 52, right: 546, top: 16, bottom: 206 };
/** Places along the speed's curve, evenly in the helper angle, so its steep ends are smooth. */
const CURVE = 181;

/** The step of 1, 2 or 5 times a power of ten that cuts `most` into six at the most. */
function stepOf(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most / 6));
  return [1, 2, 5, 10].map((k) => k * ten).find((step) => most / step <= 6) ?? 10 * ten;
}

const ticksTo = (most: number) => {
  const step = stepOf(most);
  return {
    values: Array.from({ length: Math.floor(most / step + 1e-9) + 1 }, (_, i) => i * step),
    digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)),
  };
};

/** The body's speed over one lap, from the nearest point back to it, over the pieces of equal time. */
export function PaceChart({ orbit, shown, share }: { orbit: Orbit; shown: OrbitFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { a_au, e, parts } = orbit;
  const years = inYears(shown.period_d);
  const lap = years ? shown.period_d / YEAR_D : shown.period_d;
  const most = shown.near_km_s * 1.08;
  const x = (s: number) => CHART.left + s * (CHART.right - CHART.left);
  const y = (v: number) => CHART.bottom - (v / most) * (CHART.bottom - CHART.top);
  const curve = useMemo(
    () =>
      Array.from({ length: CURVE }, (_, i) => {
        const angle = (2 * Math.PI * i) / (CURVE - 1);
        const s = Math.min(1, Math.max(0, (angle - e * Math.sin(angle)) / (2 * Math.PI)));
        return [s, at({ a_au, e, parts }, s).speed_km_s] as const;
      }),
    [a_au, e, parts],
  );
  const speeds = ticksTo(most);
  const times = ticksTo(lap);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.areas.view_pace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: parts }, (_, k) => (
        <rect
          key={k}
          x={x(k / parts)}
          y={CHART.top}
          width={(CHART.right - CHART.left) / parts}
          height={CHART.bottom - CHART.top}
          fill={hue(PIECE_HUES[k % 2])}
          fillOpacity={0.16}
        />
      ))}
      {speeds.values.map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 8} y={y(v) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(v, speeds.digits, locale)}
          </text>
        </g>
      ))}
      {times.values.map((v) => (
        <text key={v} x={x(v / lap)} y={CHART.bottom + 18} fontSize={14} textAnchor="middle" className="fill-current">
          {formatNumber(v, times.digits, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 6}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t(`experiments.areas.chart.${years ? "axis_years" : "axis_days"}`)}
      </text>
      <polyline
        points={pointsOf(curve.map(([s, v]) => [x(s), y(v)] as const))}
        fill="none"
        stroke={hue(SPEED_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle
        cx={x(share)}
        cy={y(at(orbit, share).speed_km_s)}
        r={5}
        fill={hue(SPEED_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** Newton's two ticks from the sun at the origin, and where they stand in the drawing. */
const TRICK = { width: 380, height: 254, x: 34, y: 222, tug: 0.35 };
const A: Point = [300, 20];
const B: Point = [270, 110];

/**
 * Newton's proof in one picture: from A to B in one tick; on to c in the next if nothing pulled; a
 * tug at B towards the sun S brings the body to C instead. All three triangles have the same area.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const place = ([x, y]: Point): Point => [TRICK.x + x, TRICK.y - y];
  const [free, pulled] = kicked(A, B, TRICK.tug);
  const [s, a, b, c, d] = [[0, 0] as const, A, B, free, pulled].map(place);
  const label = { fontSize: 16, fontWeight: 600, className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.areas.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={pointsOf([s, a, b])} fill="currentColor" fillOpacity={0.14} />
      <polygon points={pointsOf([s, b, c])} fill={hue(PIECE_HUES[0])} fillOpacity={0.35} />
      <polygon points={pointsOf([s, b, d])} fill={hue(PIECE_HUES[1])} fillOpacity={0.45} />
      <g stroke="currentColor" fill="none">
        <polyline points={pointsOf([a, b, d])} strokeWidth={2.5} />
        <polyline points={pointsOf([b, c])} strokeWidth={1.75} strokeDasharray="6 4" />
        <polyline points={pointsOf([a, s, b])} strokeOpacity={0.7} />
        <polyline points={pointsOf([d, s, c])} strokeOpacity={0.7} />
      </g>
      <line x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} stroke={hue(SPEED_HUE)} strokeWidth={2} strokeDasharray="3 4" />
      <circle cx={s[0]} cy={s[1]} r={7} fill={hue(SUN_HUE)} />
      {[a, b, c, d].map(([px, py]) => (
        <circle key={`${px},${py}`} cx={px} cy={py} r={4} fill="currentColor" />
      ))}
      <text x={s[0] - 5} y={s[1] + 24} {...label}>
        S
      </text>
      <text x={a[0] + 9} y={a[1] + 6} {...label}>
        A
      </text>
      <text x={b[0] + 9} y={b[1] + 6} {...label}>
        B
      </text>
      <text x={c[0] + 9} y={c[1] + 6} {...label}>
        c
      </text>
      <text x={d[0] - 10} y={d[1] - 8} textAnchor="end" {...label}>
        C
      </text>
    </svg>
  );
}
