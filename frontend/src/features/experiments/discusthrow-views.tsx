/**
 * The drawings of the page of the discus against the wind: `ThrowView`, `WindChart`, `TrickView`.
 *
 * Apart from `discusthrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `discusthrow-sections.tsx` the text below it, and this file the drawings. Every way, force and range is
 * the port's (`simulate/discusthrow.ts`), the ways to scale; the disc is drawn larger than it is.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DRAG, LIFT, WIND_M_S, type Flight, type Moment } from "./simulate/discusthrow";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the reader's throw, still air, the wind turned round, the lift and the drag. */
const OWN_HUE = 2;
const STILL_HUE = 1;
const TURNED_HUE = 4;
const LIFT_HUE = 3;
const DRAG_HUE = 5;

const f1 = (v: number) => v.toFixed(1);

/** The moment `t` seconds after the throw; past its landing the disc lies where it landed. */
function momentAt({ moments }: Flight, t: number): Moment {
  const last = moments.length - 1;
  let i = Math.min(last, Math.max(0, Math.floor(t / moments[1].t_s)));
  while (i > 0 && moments[i].t_s > t) i -= 1;
  while (i < last && moments[i + 1].t_s <= t) i += 1;
  return moments[i];
}

/** The scene: the words above, the ways in the middle, the ground with its metres and the wind's name below. */
const SCENE = { width: 440, height: 300, left: 44, right: 414, top: 104, ground: 248 } as const;
/** An arrow as long as this is as strong as the disc's weight. */
const WEIGHT_PX = 36;
/** Half the drawn disc's width, and half its middle's thickness. */
const DISC = { half: 13, thick: 3.6 } as const;
/** How many faint discs stand along the reader's way. */
const STATIONS = 6;
/** The wind's streaks: where each starts, and how high it runs. */
const STREAKS = [
  [40, 104],
  [250, 122],
  [130, 150],
  [370, 168],
  [210, 196],
  [60, 222],
] as const;

/** An arrow from a point by a step, its head at the end; too short a one is not drawn. */
function Arrow({ x, y, dx, dy, stroke }: { x: number; y: number; dx: number; dy: number; stroke: string }) {
  const length = Math.hypot(dx, dy);
  if (length < 5) return null;
  const [ux, uy] = [dx / length, dy / length];
  const head = Math.min(8, length / 2);
  const corner = (side: number) =>
    `${f1(x + dx - head * ux - side * 0.55 * head * uy)},${f1(y + dy - head * uy + side * 0.55 * head * ux)}`;
  return (
    <g>
      <line x1={x} y1={y} x2={x + dx - head * ux} y2={y + dy - head * uy} stroke={stroke} strokeWidth={3} />
      <polygon points={`${f1(x + dx)},${f1(y + dy)} ${corner(1)} ${corner(-1)}`} fill={stroke} />
    </g>
  );
}

/** The disc from the side, its front up by its tilt. */
function Disc({
  x,
  y,
  tilt,
  hue,
  faint = false,
}: {
  x: number;
  y: number;
  tilt: number;
  hue: string;
  faint?: boolean;
}) {
  return (
    <ellipse
      cx={0}
      cy={0}
      rx={DISC.half}
      ry={DISC.thick}
      transform={`translate(${f1(x)},${f1(y)}) rotate(${f1(-tilt)})`}
      fill={faint ? "none" : hue}
      stroke={hue}
      strokeWidth={faint ? 1.2 : 1.5}
      opacity={faint ? 0.5 : 1}
    />
  );
}

/** The wind drifting by as fast as it blows, on the ways' own scale. */
function Streaks({ wind, k, now }: { wind: number; k: number; now: number }) {
  if (wind === 0) return null;
  const span = SCENE.width + 60;
  const long = 6 + 3 * Math.abs(wind);
  const ahead = wind > 0 ? -1 : 1;
  return (
    <g opacity={0.35}>
      {STREAKS.map(([from, y]) => {
        const drifted = from - wind * k * now;
        const x = drifted - span * Math.floor(drifted / span) - 30;
        return <Arrow key={from} x={x - (ahead * long) / 2} y={y} dx={ahead * long} dy={0} stroke="currentColor" />;
      })}
    </g>
  );
}

/** How many metres lie between two marks of a way `far` metres long. */
const marksEvery = (far: number) => (far > 50 ? 20 : 10);

/** The ground with its metres. */
function Ground({ k, far }: { k: number; far: number }) {
  const locale = useLocale();
  const every = marksEvery(far);
  const marks = Array.from({ length: Math.floor(far / every) + 1 }, (_, i) => i * every);
  const y = SCENE.ground;
  return (
    <g>
      <line x1={8} y1={y} x2={432} y2={y} stroke="currentColor" strokeWidth={1.5} />
      {marks.map((m, i) => (
        <g key={m}>
          <line x1={SCENE.left + k * m} y1={y} x2={SCENE.left + k * m} y2={y + 5} stroke="currentColor" />
          <text x={SCENE.left + k * m} y={y + 20} fontSize={13} textAnchor="middle" className="fill-current">
            {i === marks.length - 1 ? `${formatNumber(m, 0, locale)}\u00a0m` : formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The reader's throw in its wind, in still air and in the wind turned round; without a wind the three are one. */
export interface Flown {
  own: Flight;
  still: Flight;
  turned: Flight;
}

/** The ways' names with how far each goes at the left, the forces' colours and their scale at the right. */
function SceneLegend({ flown, windy }: { flown: Flown; windy: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ways = [
    { key: windy ? "own" : "own_still", flight: flown.own, stroke: hue(OWN_HUE), dash: undefined },
    ...(windy
      ? [
          { key: "still", flight: flown.still, stroke: hue(STILL_HUE), dash: "7 4" },
          { key: "turned", flight: flown.turned, stroke: hue(TURNED_HUE), dash: "2 4" },
        ]
      : []),
  ];
  const forces = [
    { key: "lift", stroke: hue(LIFT_HUE) },
    { key: "drag", stroke: hue(DRAG_HUE) },
    { key: "weight", stroke: "currentColor" },
  ];
  return (
    <g fontSize={13} className="fill-current">
      {ways.map(({ key, flight, stroke, dash }, i) => (
        <g key={key} transform={`translate(0 ${18 + 20 * i})`}>
          <line x1={10} x2={36} y1={0} y2={0} stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <text x={43} y={4.5} fontWeight={600}>
            {t(`experiments.discusthrow.scene.${key}`, { m: formatNumber(flight.range_m, 1, locale) })}
          </text>
        </g>
      ))}
      {forces.map(({ key, stroke }, i) => (
        <g key={key} transform={`translate(290 ${18 + 20 * i})`}>
          <line x1={key === "weight" ? 0 : 12} x2={WEIGHT_PX} y1={0} y2={0} stroke={stroke} strokeWidth={3} />
          <text x={43} y={4.5}>
            {t(`experiments.discusthrow.scene.${key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The throw from the side: the reader's disc on its way with the air's two forces on it, the same throw in still air and
 * with the wind turned round beside it, and the wind drifting by.
 */
export function ThrowView({ flown, wind, tilt, now }: { flown: Flown; wind: number; tilt: number; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const windy = wind !== 0;
  const shown = windy ? [flown.own, flown.still, flown.turned] : [flown.own];
  // A steep throw is blown back at its end: it was farther out than it lands.
  const far = Math.max(...shown.flatMap(({ moments }) => moments.map((m) => m.x_m)));
  const top = Math.max(...shown.map(({ top_m }) => top_m));
  const k = Math.min((SCENE.right - SCENE.left) / far, (SCENE.ground - SCENE.top - 6) / top);
  // The disc lies on the ground, not in it.
  const place = (m: Moment) => [SCENE.left + k * m.x_m, SCENE.ground - 4 - k * m.y_m] as const;
  const way = ({ moments }: Flight) =>
    moments
      .filter((_, i) => i % 5 === 0 || i === moments.length - 1)
      .map((m) => place(m).map(f1).join(","))
      .join(" ");
  const at = momentAt(flown.own, now);
  const [x, y] = place(at);
  const along = at.vx_m_s + wind;
  const u = Math.hypot(along, at.vy_m_s) || 1;
  const [ex, ey] = [along / u, at.vy_m_s / u];
  const lift = WEIGHT_PX * at.lift;
  const drag = WEIGHT_PX * at.drag;
  const says = wind > 0 ? "ahead" : windy ? "behind" : "calm";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.discusthrow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Streaks wind={wind} k={k} now={now} />
      <Ground k={k} far={far} />
      <g fill="none" strokeWidth={2}>
        {windy && <polyline points={way(flown.turned)} stroke={hue(TURNED_HUE)} strokeDasharray="2 4" />}
        {windy && <polyline points={way(flown.still)} stroke={hue(STILL_HUE)} strokeDasharray="7 4" />}
        <polyline points={way(flown.own)} stroke={hue(OWN_HUE)} />
      </g>
      {Array.from({ length: STATIONS }, (_, i) => {
        const [sx, sy] = place(momentAt(flown.own, (i / (STATIONS - 1)) * flown.own.time_s));
        return <Disc key={i} x={sx} y={sy} tilt={tilt} hue={hue(OWN_HUE)} faint />;
      })}
      <Arrow x={x} y={y} dx={-lift * ey} dy={-lift * ex} stroke={hue(LIFT_HUE)} />
      <Arrow x={x} y={y} dx={-drag * ex} dy={drag * ey} stroke={hue(DRAG_HUE)} />
      <Disc x={x} y={y} tilt={tilt} hue={hue(OWN_HUE)} />
      <SceneLegend flown={flown} windy={windy} />
      <text x={220} y={290} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {t(`experiments.discusthrow.scene.${says}`, { v: formatNumber(Math.abs(wind), 1, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 244, left: 38, right: 304, top: 34, base: 192 } as const;

/** How far the throw goes over the wind: the reader's own, unchanged, and the best one for each wind. */
export function WindChart({
  winds,
  own,
  best,
  wind,
  range,
}: {
  winds: readonly number[];
  own: readonly number[];
  best: readonly number[];
  wind: number;
  range: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const least = Math.min(range, ...own, ...best);
  const most = Math.max(range, ...own, ...best);
  const every = [5, 10, 20].find((step) => (most - least) / step <= 5) ?? 40;
  const low = Math.floor(least / every) * every;
  const high = Math.ceil(most / every) * every;
  const x = (w: number) => left + ((w - WIND_M_S[0]) / (WIND_M_S[1] - WIND_M_S[0])) * (right - left);
  const y = (m: number) => base - ((m - low) / (high - low)) * (base - top);
  const line = (ranges: readonly number[]) => ranges.map((m, i) => `${f1(x(winds[i]))},${f1(y(m))}`).join(" ");
  const c = (key: string) => t(`experiments.discusthrow.chart.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.discusthrow.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: Math.round((high - low) / every) + 1 }, (_, i) => low + i * every).map((m) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={m === low ? 1 : 0.2} />
          <text x={left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={top} x2={x(0)} y2={base} stroke="currentColor" strokeOpacity={0.4} />
      {[-10, -5, 0, 5, 10].map((w) => (
        <text key={w} x={x(w)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(w, 0, locale)}
        </text>
      ))}
      <g fill="none" strokeWidth={2.2}>
        <polyline points={line(best)} stroke={hue(LIFT_HUE)} strokeDasharray="7 4" />
        <polyline points={line(own)} stroke={hue(OWN_HUE)} />
      </g>
      <circle cx={x(wind)} cy={y(range)} r={5} fill={hue(OWN_HUE)} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {c("axis")}
        </text>
        <text x={left - 4} y={CHART.height - 14}>
          {c("behind")}
        </text>
        <text x={right + 6} y={CHART.height - 14} textAnchor="end">
          {c("ahead")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing: both coefficients over the angle, from edge-on to square to the stream. */
const TRICK = { width: 320, height: 256, left: 38, right: 304, top: 36, base: 178 } as const;
/** Where lift is most times the drag, among the tunnel's angles. */
const KEENEST_DEG = 10;

/** How the lift runs ahead of the drag at a small angle, and breaks off at a large one. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = TRICK;
  const x = (deg: number) => left + (deg / 90) * (right - left);
  const y = (c: number) => base - c * (base - top);
  const line = (table: readonly number[]) => table.map((c, i) => `${f1(x(5 * i))},${f1(y(c))}`).join(" ");
  const s = (key: string) => t(`experiments.discusthrow.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.discusthrow.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((c) => (
        <g key={c}>
          <line x1={left} y1={y(c)} x2={right} y2={y(c)} stroke="currentColor" strokeOpacity={c === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(c) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(c, 1, locale)}
          </text>
        </g>
      ))}
      <line x1={x(KEENEST_DEG)} y1={top} x2={x(KEENEST_DEG)} y2={base} stroke="currentColor" strokeDasharray="3 3" />
      <g fill="none" strokeWidth={2.4}>
        <polyline points={line(LIFT)} stroke={hue(LIFT_HUE)} />
        <polyline points={line(DRAG)} stroke={hue(DRAG_HUE)} />
      </g>
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {s("axis")}
        </text>
        {[0, KEENEST_DEG, 30, 60, 90].map((deg) => (
          <text key={deg} x={x(deg)} y={base + 17} textAnchor="middle">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        <text x={160} y={base + 36} textAnchor="middle">
          {s("foot")}
        </text>
        {(["lift", "drag"] as const).map((key, i) => (
          <text key={key} x={i === 0 ? 90 : 230} y={base + 62} textAnchor="middle" fontWeight={600}>
            <tspan fill={hue(key === "lift" ? LIFT_HUE : DRAG_HUE)}>{"\u25a0 "}</tspan>
            {s(key)}
          </text>
        ))}
      </g>
    </svg>
  );
}
