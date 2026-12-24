/**
 * The drawings of the page on the boat against the wind: `SceneView`, `PolarChart`, `TrickView`, and the way
 * over the lake (`onward`). The page holds the state and the play, `sail-sections.tsx` the text below it.
 * Every speed, angle and force drawn is the port's (`simulate/sail.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, MARK_M, type Boat, type Courses, type Craft, type SailFigures } from "./simulate/sail";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the wind felt, the sail's force, its part ahead, its part to the side. */
const FELT_HUE = 0;
const SAIL_HUE = 1;
const AHEAD_HUE = 2;
const SIDE_HUE = 3;

/** The scene in its own units: the lake from above at the left, the craft large at the right, the legend. */
const SCENE = { width: 560, height: 330, lakeRight: 236, cx: 124, top: 56, bottom: 246, mx: 400, my: 138 } as const;
/** The widest the zigzag may go to either side of the buoys' line, metres. */
const LANE_M = 60;
/** How many times as fast as in reality the craft goes over the lake. */
export const PACE = 8;
/** How long it lies at the buoy before it starts over, seconds. */
const REST_S = 1.5;
/** The longest arrow of a force and of a wind in the large drawing, its units. */
const ARROW = { force: 92, wind: 104, gap: 16 } as const;

const radians = (deg: number) => (deg * Math.PI) / 180;
/** Straight across the wind the craft gains nothing, and there is no way to a buoy. */
const isAcross = (courseDeg: number) => Math.abs(Math.cos(radians(courseDeg))) < 1e-9;

/** One lap's way in metres: to the buoy, or across the wind once to and fro. */
function lap(courseDeg: number): number {
  return isAcross(courseDeg) ? 4 * LANE_M : MARK_M / Math.abs(Math.cos(radians(courseDeg)));
}

/** The share of the lap done after `dt` more seconds; from 1 to 2 the craft lies at the buoy. */
export function onward(done: number, dt: number, speed: number, courseDeg: number): number {
  if (done >= 1) {
    const rested = done + dt / REST_S;
    return rested >= 2 || isAcross(courseDeg) ? 0 : rested;
  }
  return Math.min(1, done + (dt * PACE * speed) / lap(courseDeg));
}

/** The zigzag: where the craft is after this share of its lap, metres from the start, which way it goes
 *  (1 to the right, -1 to the left), and the corners it has rounded. */
function zigzag(courseDeg: number, done: number) {
  const share = Math.min(1, done);
  const across = isAcross(courseDeg);
  const sideways = across ? 4 * LANE_M : MARK_M * Math.abs(Math.tan(radians(courseDeg)));
  const legs = Math.max(1, Math.ceil(sideways / (4 * LANE_M)));
  const wide = sideways / (4 * legs);
  const at = (q: number) => {
    const u = (q * legs) % 1;
    const x = u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4;
    return { x: wide * x, y: across ? 0 : q * MARK_M };
  };
  const phase = (share * legs) % 1;
  const corners = Array.from({ length: 2 * legs }, (_, j) => (2 * j + 1) / (4 * legs)).filter((q) => q < share);
  return { ...at(share), tack: phase >= 0.25 && phase < 0.75 ? -1 : 1, trail: [0, ...corners, share].map(at) };
}

/** A line with a head at its end; without the head where it is too short to carry one. */
function Arrow({
  from,
  to,
  stroke,
  width = 3,
  dash,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  stroke: string;
  width?: number;
  dash?: string;
}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 0.5) return null;
  const [ex, ey] = [dx / long, dy / long];
  const head = long > 12 ? 9 : 0;
  const [bx, by] = [to[0] - ex * head, to[1] - ey * head];
  return (
    <g>
      <line
        x1={from[0]}
        y1={from[1]}
        x2={bx}
        y2={by}
        stroke={stroke}
        strokeWidth={width}
        strokeDasharray={dash}
        strokeLinecap="butt"
      />
      {head > 0 && (
        <path
          d={`M${to[0]},${to[1]} L${bx - ey * 5},${by + ex * 5} L${bx + ey * 5},${by - ex * 5} Z`}
          fill={stroke}
          stroke="none"
        />
      )}
    </g>
  );
}

/** The craft from above, its bow up, `size` units long, its sail to the right: curved while the wind
 *  presses on it, wavy while it flutters. */
function CraftShape({ craft, sailDeg, loose, size }: { craft: Craft; sailDeg: number; loose: boolean; size: number }) {
  const hue = useChartHue();
  const s = size / 100;
  const [sin, cos] = [Math.sin(radians(sailDeg)), Math.cos(radians(sailDeg))];
  // Along the sail from the mast aft, and across it to the lee side.
  const at = (along: number, out: number) => `${(along * sin + out * cos) * s},${(along * cos - out * sin) * s}`;
  const sail = loose
    ? `M0,0 Q${at(12, 7)} ${at(24, 0)} T${at(48, 0)}`
    : `M0,0 Q${at(20, craft === "keelboat" ? 13 : 8)} ${at(48, 0)}`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {craft === "keelboat" ? (
        <path
          d={`M0,${-48 * s} Q${24 * s},${-10 * s} ${13 * s},${52 * s} L${-13 * s},${52 * s} Q${-24 * s},${-10 * s} 0,${-48 * s} Z`}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={Math.max(1.2, 2 * s)}
        />
      ) : (
        <g stroke="currentColor" fill="none">
          <line x1={0} y1={-50 * s} x2={0} y2={50 * s} strokeWidth={Math.max(2.5, 9 * s)} />
          <line x1={-34 * s} y1={26 * s} x2={34 * s} y2={26 * s} strokeWidth={Math.max(1.2, 3 * s)} />
          {[-34, 34].map((x) => (
            <line key={x} x1={x * s} y1={16 * s} x2={x * s} y2={36 * s} strokeWidth={Math.max(1.6, 4 * s)} />
          ))}
        </g>
      )}
      <path d={sail} fill="none" stroke={hue(SAIL_HUE)} strokeWidth={Math.max(2, 4.5 * s)} />
    </g>
  );
}

/** The lake from above, the wind from the top: two buoys 300 m apart, the way so far, the craft on it. */
function Lake({ boat, shown, done }: { boat: Boat; shown: SailFigures; done: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = (SCENE.bottom - SCENE.top) / MARK_M;
  const upwind = boat.course_deg <= 90;
  const place = zigzag(boat.course_deg, done);
  const x = (m: number) => SCENE.cx + m * scale;
  const y = (m: number) => (upwind ? SCENE.bottom - m * scale : SCENE.top + m * scale);
  const target = upwind ? SCENE.top : SCENE.bottom;
  const winds = [SCENE.cx - 60, SCENE.cx - 40, SCENE.cx - 20];
  return (
    <g>
      <rect
        x={8}
        y={8}
        width={SCENE.lakeRight - 8}
        height={256}
        rx={6}
        fill={boat.craft === "keelboat" ? hue(FELT_HUE) : "currentColor"}
        fillOpacity={boat.craft === "keelboat" ? 0.12 : 0.05}
      />
      {winds.map((at) => (
        <Arrow key={at} from={[at, 14]} to={[at, 38]} stroke="currentColor" width={2} />
      ))}
      <text x={SCENE.cx} y={31} fontSize={14} className="fill-current">
        {`${formatNumber(boat.wind_m_s, 1, locale)} m/s`}
      </text>
      <g stroke="currentColor" strokeWidth={1} aria-hidden>
        <line x1={22} y1={SCENE.top} x2={22} y2={SCENE.bottom} />
        <line x1={17} y1={SCENE.top} x2={27} y2={SCENE.top} />
        <line x1={17} y1={SCENE.bottom} x2={27} y2={SCENE.bottom} />
      </g>
      <text x={29} y={154} fontSize={14} className="fill-current">
        {t("experiments.sail.scene.metres", { m: MARK_M })}
      </text>
      {[SCENE.top, SCENE.bottom].map((at) => (
        <circle
          key={at}
          cx={SCENE.cx}
          cy={at}
          r={6}
          fill={at === target && !isAcross(boat.course_deg) ? hue(AHEAD_HUE) : "var(--bg-surface)"}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <polyline
        points={place.trail.map((p) => `${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <g transform={`translate(${x(place.x)} ${y(place.y)}) scale(${place.tack} 1) rotate(${boat.course_deg})`}>
        <CraftShape
          craft={boat.craft}
          sailDeg={Math.min(boat.boom_deg, shown.apparent_deg)}
          loose={shown.state === "flutters"}
          size={30}
        />
      </g>
    </g>
  );
}

/** The craft large on its leg to the right: both winds, the sail's force and its two parts. */
function CloseUp({ boat, shown }: { boat: Boat; shown: SailFigures }) {
  const hue = useChartHue();
  const total = Math.hypot(shown.lift_n, shown.drag_n);
  const n = total > 0 ? ARROW.force / total : 0;
  const [side, ahead] = [shown.side_n * n, shown.drive_n * n];
  const beta = radians(shown.apparent_deg);
  const from = (far: number, angle: number) => [-Math.sin(angle) * far, -Math.cos(angle) * far] as const;
  const gamma = radians(boat.course_deg);
  return (
    <g transform={`translate(${SCENE.mx} ${SCENE.my}) rotate(${boat.course_deg})`}>
      <CraftShape
        craft={boat.craft}
        sailDeg={Math.min(boat.boom_deg, shown.apparent_deg)}
        loose={shown.state === "flutters"}
        size={150}
      />
      <Arrow from={from(ARROW.wind, gamma)} to={from(ARROW.gap, gamma)} stroke="currentColor" width={2} />
      <Arrow from={from(ARROW.wind, beta)} to={from(ARROW.gap, beta)} stroke={hue(FELT_HUE)} width={3.5} />
      <Arrow from={[0, 0]} to={[-side, 0]} stroke={hue(SIDE_HUE)} dash="4 3" />
      <Arrow from={[0, 0]} to={[side, 0]} stroke={hue(SIDE_HUE)} />
      <Arrow from={[0, 0]} to={[side, -ahead]} stroke={hue(SAIL_HUE)} width={3.5} />
      <Arrow from={[0, 0]} to={[0, -ahead]} stroke={hue(AHEAD_HUE)} width={4.5} />
      <circle r={4} fill="currentColor" />
    </g>
  );
}

/** The arrows' names, two beside each other. */
function Legend({ craft }: { craft: Craft }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    { key: "wind", stroke: "currentColor", dash: undefined },
    { key: "felt", stroke: hue(FELT_HUE), dash: undefined },
    { key: "force", stroke: hue(SAIL_HUE), dash: undefined },
    { key: "ahead", stroke: hue(AHEAD_HUE), dash: undefined },
    { key: "side", stroke: hue(SIDE_HUE), dash: undefined },
    { key: craft === "keelboat" ? "keel" : "runners", stroke: hue(SIDE_HUE), dash: "4 3" },
  ];
  return (
    <g>
      {rows.map(({ key, stroke, dash }, i) => {
        const [x, y] = [14 + (i % 2) * 274, 285 + Math.floor(i / 2) * 18];
        return (
          <g key={key}>
            <line x1={x} y1={y - 5} x2={x + 20} y2={y - 5} stroke={stroke} strokeWidth={3.5} strokeDasharray={dash} />
            <text x={x + 27} y={y} fontSize={14} className="fill-current">
              {t(`experiments.sail.scene.${key}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The lake with the zigzag, the craft large beside it with its winds and forces, and the arrows' names. */
export function SceneView({ boat, shown, done }: { boat: Boat; shown: SailFigures; done: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sail.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lake boat={boat} shown={shown} done={done} />
      <CloseUp boat={boat} shown={shown} />
      <Legend craft={boat.craft} />
    </svg>
  );
}

/** The chart's frame, in its own units: the craft's place, the longest speed, the legend's left edge. */
const POLAR = { width: 340, height: 236, cx: 34, cy: 118, r: 100, words: 172 } as const;

/** How fast the craft goes on every course with its best sail: the further from the middle, the faster;
 *  the curve's highest point is the best way to windward. */
export function PolarChart({ boat, shown, found }: { boat: Boat; shown: SailFigures; found: Courses }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(boat.wind_m_s, ...found.trims.map((trim) => trim.speed_m_s));
  const at = (courseDeg: number, speed: number) => {
    const far = (speed / most) * POLAR.r;
    return [POLAR.cx + far * Math.sin(radians(courseDeg)), POLAR.cy - far * Math.cos(radians(courseDeg))] as const;
  };
  const line = (points: (readonly [number, number])[]) =>
    points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const half = Array.from({ length: 37 }, (_, i) => i * 5);
  const best = at(found.best.course_deg, found.best.speed_m_s);
  const here = at(boat.course_deg, shown.speed_m_s);
  const label = { fontSize: 11, className: "fill-current" } as const;
  const word = (key: string, o?: Record<string, string>) => t(`experiments.sail.chart.${key}`, o);
  const rows = [
    { key: "speeds", mark: <line x1={0} x2={16} y1={-4} y2={-4} stroke={hue(SAIL_HUE)} strokeWidth={2.5} /> },
    { key: "wind", mark: <line x1={0} x2={16} y1={-4} y2={-4} stroke="currentColor" strokeDasharray="3 3" /> },
    { key: "best", mark: <circle cx={8} cy={-4} r={4.5} fill="none" stroke={hue(AHEAD_HUE)} strokeWidth={2} /> },
    { key: "here", mark: <circle cx={8} cy={-4} r={4} fill="currentColor" /> },
  ];
  return (
    <svg
      viewBox={`0 0 ${POLAR.width} ${POLAR.height}`}
      role="img"
      aria-label={t("experiments.sail.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 45, 90, 135, 180].map((deg) => {
        const [x, y] = at(deg, most);
        return <line key={deg} x1={POLAR.cx} y1={POLAR.cy} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.35} />;
      })}
      {[45, 90, 135].map((deg) => {
        const [x, y] = at(deg, most * 1.05);
        return (
          <text key={deg} x={x} y={y + 4} {...label}>
            {`${deg}°`}
          </text>
        );
      })}
      <Arrow from={[14, 14]} to={[14, 40]} stroke="currentColor" width={2} />
      <polyline
        points={line(half.map((deg) => at(deg, boat.wind_m_s)))}
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <polyline
        points={line(found.trims.map((trim) => at(trim.course_deg, trim.speed_m_s)))}
        fill="none"
        stroke={hue(SAIL_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <line x1={POLAR.cx} y1={best[1]} x2={best[0]} y2={best[1]} stroke={hue(AHEAD_HUE)} strokeDasharray="2 2" />
      <circle cx={best[0]} cy={best[1]} r={4.5} fill="none" stroke={hue(AHEAD_HUE)} strokeWidth={2} />
      <circle cx={here[0]} cy={here[1]} r={4} fill="currentColor" />
      {rows.map(({ key, mark }, i) => (
        <g key={key} transform={`translate(${POLAR.words} ${72 + i * 26})`}>
          {mark}
          <text x={22} y={0} {...label}>
            {word(key, { deg: formatNumber(found.best.course_deg, 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The two crafts on their best way to windward in 5 m/s, for the trick. */
const BEST = [
  { craft: "keelboat", wind_m_s: 5, course_deg: 42, boom_deg: 0 },
  { craft: "iceboat", wind_m_s: 5, course_deg: 52, boom_deg: 0 },
] as const;
const TRICK = { width: 340, height: 212, left: 14, long: 190, bases: [116, 188] } as const;

/** Why the ice yacht is so fast: the felt wind's angle off the bow is the sail's angle of drag and the
 *  hull's laid on each other, and on the ice the hull's is next to nothing. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const label = { fontSize: 11, className: "fill-current" } as const;
  const word = (key: string, deg?: number) =>
    t(`experiments.sail.trick.${key}`, deg === undefined ? undefined : { deg: formatNumber(deg, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.sail.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {BEST.map((boat, i) => {
        const f = figures(boat);
        const base = TRICK.bases[i];
        const hull = f.hull_deg ?? 0;
        const tip = (deg: number, far: number = TRICK.long) =>
          [TRICK.left + far * Math.cos(radians(deg)), base - far * Math.sin(radians(deg))] as const;
        const wedge = (from: number, to: number) => {
          const [a, b] = [tip(from), tip(to)];
          return `M${TRICK.left},${base} L${a.join(",")} A${TRICK.long},${TRICK.long} 0 0 0 ${b.join(",")} Z`;
        };
        const right = TRICK.left + TRICK.long + 10;
        const sailRow = i === 0 ? base - 56 : base - 21;
        return (
          <g key={boat.craft}>
            <path d={wedge(0, hull)} fill={hue(SIDE_HUE)} fillOpacity={0.55} />
            <path d={wedge(hull, f.apparent_deg)} fill={hue(SAIL_HUE)} fillOpacity={0.55} />
            <Arrow from={tip(f.apparent_deg, TRICK.long + 14)} to={tip(f.apparent_deg, 4)} stroke={hue(FELT_HUE)} />
            <line x1={TRICK.left} y1={base} x2={TRICK.width - 12} y2={base} stroke="currentColor" strokeWidth={1.5} />
            <text x={right} y={sailRow} {...label}>
              {word("sail", f.sail_deg)}
            </text>
            <text x={right} y={i === 0 ? base - 20 : base - 6} {...label}>
              {hull < 1 ? word("ice") : word("water", hull)}
            </text>
            <text x={TRICK.left} y={base + 14} {...label}>
              {word(boat.craft, f.apparent_deg)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
