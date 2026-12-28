/**
 * The drawings of the pole vault: `SceneView`, `EnergyView`, `SpeedView`.
 *
 * The page (`polevault-page.tsx`) holds the state and the play, `polevault-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/polevault.ts`); the jumper's limbs are a sketch.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BAR_M,
  bareHeight,
  BOX_M,
  measuredPeak,
  motionM,
  poleShape,
  RECORD_M,
  RECORD_RUN_M_S,
  RUN_S,
  running,
  type Moment,
  type Vault,
  type VaultFigures,
} from "./simulate/polevault";
import { STAGE, VIEW_FRAME } from "./stage";

const HEIGHT_HUE = 2;
const MOTION_HUE = 1;
const POLE_HUE = 3;

interface Point {
  x: number;
  y: number;
}

/** The scene in its own units, and the metres it shows: always the same, so that vaults can be compared. */
const SCENE = { width: 420, height: 336, scale: 42, left: -6.1, ground: 314 };
const at = ({ x, y }: Point): Point => ({
  x: (x - SCENE.left) * SCENE.scale,
  y: SCENE.ground - y * SCENE.scale,
});
const spot = (p: Point) => `${at(p).x.toFixed(1)},${at(p).y.toFixed(1)}`;
const line = (points: readonly Point[]) => points.map(spot).join(" ");

const radians = (deg: number) => (deg * Math.PI) / 180;
const from = (p: Point, deg: number, far: number): Point => ({
  x: p.x + far * Math.cos(radians(deg)),
  y: p.y + far * Math.sin(radians(deg)),
});
const between = (a: number, b: number, share: number) => a + (b - a) * Math.min(1, Math.max(0, share));

/** The sketched body, m: trunk, thigh and shin, upper arm and forearm, the head's radius and how far it sits from the shoulders. */
const BODY = { trunk: 0.5, thigh: 0.47, shin: 0.47, arm: 0.31, head: 0.11, neck: 0.2 };
/** How far his feet rise over his hand's height until the legs point straight up, as a share of a full swing past it. */
const FULL_LIFT = 1.3;
/** From letting go until he hangs over the bar like a hook, s, and his strides a second in the run-up. */
const FOLD_S = 0.55;
const STRIDES = 2.2;

/** The joint between two points that are nearer than two links of length `link`, on the side `side`. */
function joint(a: Point, b: Point, link: number, side: 1 | -1): Point {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const far = Math.hypot(dx, dy) || 1e-9;
  const out = Math.sqrt(Math.max(0, link ** 2 - (far / 2) ** 2)) * side;
  return { x: (a.x + b.x) / 2 - (dy / far) * out, y: (a.y + b.y) / 2 + (dx / far) * out };
}

/** Where trunk and legs point, degrees from the runway: hanging, swung up head down, and hooked over the bar once he has let go. */
function posture(m: Moment, lift0: number, freeS: number | null): { trunk: number; legs: number } {
  const swung = Math.max(0, m.lift_m - lift0) / FULL_LIFT;
  const loose = m.held || freeS === null ? 0 : (m.t_s - freeS) / FOLD_S;
  const trunk = between(90, 235, swung);
  const legs = between(-90, 88, swung * 1.25);
  return { trunk: between(trunk, Math.max(trunk, 225), loose), legs: between(legs, Math.min(legs, -35), loose) };
}

/** Whether he runs, and how far the two feet are apart in the stride: a share from −1 to 1. */
const strideOf = (m: Moment) => (m.t_s < 0 ? Math.sin(2 * Math.PI * STRIDES * m.t_s) : 0);

/** How long before the take-off the drawn body rises to its height there, and the pole's hand from the hip to overhead, s. */
const RISE_S = 0.12;
const PLANT_S = 0.25;

/** Where the drawing has the hips and the upper hand: the engine's, but for the run-up, in which he carries the pole at the hip. */
function placed(m: Moment, start: Moment): { hips: Point; hand: Point } {
  const overhead = start.y_m - start.lift_m;
  if (m.t_s >= 0) return { hips: { x: m.x_m, y: m.y_m }, hand: { x: m.x_m, y: m.y_m - m.lift_m } };
  return {
    hips: { x: m.x_m, y: between(start.y_m, m.y_m, -m.t_s / RISE_S) },
    hand: { x: m.x_m, y: between(overhead, m.y_m + 0.1, -m.t_s / PLANT_S) },
  };
}

/** The jumper: centre of mass at the hips, a trunk with a head, two legs and two arms that reach for the pole. */
function Jumper({
  moment,
  start,
  freeS,
  pale = false,
}: {
  moment: Moment;
  start: Moment;
  freeS: number | null;
  pale?: boolean;
}) {
  const { hips, hand } = placed(moment, start);
  const { trunk, legs } = posture(moment, start.lift_m, freeS);
  const shoulders = from(hips, trunk, BODY.trunk);
  const head = from(shoulders, trunk, BODY.neck);
  const stride = strideOf(moment);
  const feet = [32 * stride, -32 * stride].map((open) => {
    const knee = from(hips, legs + open, BODY.thigh);
    return [hips, knee, from(knee, legs + open - Math.abs(open) * 0.9, BODY.shin)];
  });
  // Free, the arms trail behind; on the pole the upper hand is where the engine has it.
  const reach = moment.held ? hand : from(shoulders, trunk - 30, 2 * BODY.arm);
  const elbow = joint(shoulders, reach, BODY.arm, 1);
  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={pale ? 0.3 : 1}>
      {!pale && <polyline points={line([shoulders, elbow, reach])} strokeWidth={3} />}
      <polyline points={line([hips, shoulders])} strokeWidth={5.5} />
      {feet.map((leg, i) => (
        <polyline key={i} points={line(leg)} strokeWidth={4} />
      ))}
      <circle cx={at(head).x} cy={at(head).y} r={BODY.head * SCENE.scale} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The pole from the box to the hand, bent away from the jumper; carried level in the run-up; fallen back once he has let go. */
function polePoints(vault: Vault, m: Moment, start: Moment): Point[] {
  const { hand } = placed(m, start);
  const tip: Point = { x: 0, y: -BOX_M };
  if (m.t_s < 0) {
    // Lowered from a third of a right angle to its place in the box while he runs.
    const down = Math.atan2(hand.y - tip.y, Math.sqrt(Math.max(0, vault.grip_m ** 2 - (hand.y - tip.y) ** 2)));
    const angle = -((down * 180) / Math.PI) + 38 * Math.min(1, -m.t_s / PLANT_S);
    return [hand, from(hand, angle, vault.grip_m)];
  }
  const far = Math.hypot(hand.x - tip.x, hand.y - tip.y);
  const [ex, ey] = [(hand.x - tip.x) / far, (hand.y - tip.y) / far];
  // Seen from the box the jumper is on the left of the chord, so the bow goes to its right.
  return poleShape(m.chord).map(([along, aside]) => ({
    x: tip.x + vault.grip_m * (along * ex + aside * ey),
    y: tip.y + vault.grip_m * (along * ey - aside * ex),
  }));
}

/** The pole left alone, tipping back from where he let go of it. */
function fallenPole(vault: Vault, trace: readonly Moment[], m: Moment): Point[] {
  const free = trace.find((one) => !one.held) ?? m;
  const angle = (Math.atan2(free.y_m - free.lift_m + BOX_M, free.x_m) * 180) / Math.PI;
  const tip: Point = { x: 0, y: -BOX_M };
  return [tip, from(tip, angle + 40 * (m.t_s - free.t_s) ** 2, vault.grip_m)];
}

/** How far the ground, the mat and the heights' lines run on beside the scene, where the drawing's frame is wider than it. */
const BESIDE = 600;

/** The runway with the box, the mat, the upright with the bar on it, seen from its end, and the heights beside them. */
function Ground({ vault }: { vault: Vault }) {
  const locale = useLocale();
  const bar = at({ x: BAR_M, y: vault.bar_m });
  const [box, mat] = [at({ x: 0, y: 0 }), at({ x: BAR_M + 0.2, y: 0.8 })];
  const deep = BOX_M * SCENE.scale;
  return (
    <g>
      <path
        d={`M${-BESIDE},${SCENE.ground} H${box.x - 34} L${box.x},${SCENE.ground + deep} V${SCENE.ground} H${SCENE.width + BESIDE} V${SCENE.height + BESIDE} H${-BESIDE} Z`}
        fill="currentColor"
        fillOpacity={0.3}
      />
      <rect
        x={mat.x}
        y={mat.y}
        width={SCENE.width + BESIDE - mat.x}
        height={SCENE.ground - mat.y}
        fill="currentColor"
        fillOpacity={0.15}
      />
      {[1, 2, 3, 4, 5, 6, 7].map((m) => (
        <g key={m}>
          <line
            x1={30}
            x2={SCENE.width + BESIDE}
            y1={at({ x: 0, y: m }).y}
            y2={at({ x: 0, y: m }).y}
            stroke="currentColor"
            strokeOpacity={0.14}
          />
          <text x={4} y={at({ x: 0, y: m }).y + 4} fontSize={12} className="fill-current">
            {`${formatNumber(m, 0, locale)}\u00a0m`}
          </text>
        </g>
      ))}
      <line
        x1={bar.x}
        x2={bar.x}
        y1={bar.y}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />
      <circle cx={bar.x} cy={bar.y} r={4.5} fill="currentColor" />
    </g>
  );
}

/** The jumper is drawn again, pale, at these shares of his way to the highest point and after it. */
const PASSED = [0, 0.3, 0.6, 0.85];

/**
 * The vault from the side, to scale: the pole, bent as the force on it bends an elastic rod, the jumper, his centre of mass's path (dashed), the
 * bar from its end, and, pale, where he was before.
 */
export function SceneView({
  vault,
  trace,
  shown,
  moment,
}: {
  vault: Vault;
  trace: readonly Moment[];
  shown: VaultFigures;
  moment: Moment;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const start = trace[0];
  const passed = PASSED.map(
    (share) => trace[Math.round((share * (trace.length - 1) * shown.peak_s) / trace[trace.length - 1].t_s)],
  );
  const pole = moment.held ? polePoints(vault, moment, start) : fallenPole(vault, trace, moment);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.polevault.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground vault={vault} />
      <polyline
        points={line(trace.filter((_, i) => i % 5 === 0).map((m) => ({ x: m.x_m, y: m.y_m })))}
        fill="none"
        stroke={hue(HEIGHT_HUE)}
        strokeWidth={1.8}
        strokeDasharray="6 5"
      />
      {passed
        .filter((m) => m.t_s < moment.t_s - 0.12)
        .map((m) => (
          <Jumper key={m.t_s} moment={m} start={start} freeS={shown.free_s} pale />
        ))}
      <polyline
        points={line(pole)}
        fill="none"
        stroke={hue(POLE_HUE)}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Jumper moment={moment} start={start} freeS={shown.free_s} />
    </svg>
  );
}

const CHART = { width: 340, height: 236, left: 30, right: 332, top: 42, base: 206 };

/**
 * Where the energy is, as heights stacked on one another, over the time up to the highest point: the height reached, the motion, the pole;
 * dashed the bare estimate, which the stack leaves at the take-off and comes back to by the jumper's own work.
 */
export function EnergyView({
  vault,
  trace,
  shown,
  moment,
}: {
  vault: Vault;
  trace: readonly Moment[];
  shown: VaultFigures;
  moment: Moment;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.polevault.energy.${key}`);
  const upward = trace.filter((m, i) => m.t_s <= shown.peak_s && i % 4 === 0);
  const all = [running(vault, -RUN_S), running(vault, 0), ...upward];
  const total = (m: Moment) => m.y_m + motionM(m) + m.pole_m;
  const most = Math.ceil(Math.max(shown.bare_m, ...all.map(total)));
  const x = (s: number) => CHART.left + ((s + RUN_S) / (shown.peak_s + RUN_S)) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / most) * (CHART.base - CHART.top);
  const area = (low: (m: Moment) => number, high: (m: Moment) => number) => {
    const point = (m: Moment, v: number) => `${x(m.t_s).toFixed(1)},${y(v).toFixed(1)}`;
    return [...all.map((m) => point(m, high(m))), ...[...all].reverse().map((m) => point(m, low(m)))].join(" ");
  };
  const layers = [
    {
      key: "height",
      fill: hue(HEIGHT_HUE),
      points: area(
        () => 0,
        (m) => m.y_m,
      ),
    },
    {
      key: "motion",
      fill: hue(MOTION_HUE),
      points: area(
        (m) => m.y_m,
        (m) => m.y_m + motionM(m),
      ),
    },
    { key: "pole", fill: hue(POLE_HUE), points: area((m) => m.y_m + motionM(m), total) },
  ];
  const now = x(Math.min(moment.t_s, shown.peak_s));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.polevault.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {layers.map(({ key, fill }, i) => (
        <g key={key}>
          <rect x={8 + i * 110} y={8} width={11} height={11} fill={fill} />
          <text x={23 + i * 110} y={18} fontSize={11.5} className="fill-current">
            {words(key)}
          </text>
        </g>
      ))}
      {layers.map(({ key, fill, points }) => (
        <polygon key={key} points={points} fill={fill} fillOpacity={0.8} />
      ))}
      {Array.from({ length: most }, (_, i) => i + 1).map((m) => (
        <text key={m} x={CHART.left - 5} y={y(m) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={6} y={36} fontSize={11} className="fill-current">
        {"m"}
      </text>
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(shown.bare_m)}
        y2={y(shown.bare_m)}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={now} x2={now} y1={CHART.top - 8} y2={CHART.base} stroke="currentColor" strokeWidth={2} />
      <text x={x(0)} y={CHART.base + 17} fontSize={11} textAnchor="middle" className="fill-current">
        {words("takeoff")}
      </text>
      <text x={CHART.right} y={CHART.base + 17} fontSize={11} textAnchor="end" className="fill-current">
        {words("top")}
      </text>
    </svg>
  );
}

/** The trick's chart: its own units, the run-ups and the heights it shows, m/s and m, and the run-ups the study measured. */
const SPEEDS = {
  width: 340,
  height: 250,
  left: 30,
  right: 326,
  top: 30,
  base: 206,
  low: 4,
  high: 11,
  least: 1,
  most: 7,
};
const STUDIED = [4.5, 8.5] as const;

/**
 * Height over run-up speed: what the run is worth with the body's own height (a curve), what one athlete reached (a straight line, as far as he was
 * measured), and the world record at the speed given for its holder.
 */
export function SpeedView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.polevault.speed.${key}`);
  const x = (v: number) => SPEEDS.left + ((v - SPEEDS.low) / (SPEEDS.high - SPEEDS.low)) * (SPEEDS.right - SPEEDS.left);
  const y = (m: number) =>
    SPEEDS.base - ((m - SPEEDS.least) / (SPEEDS.most - SPEEDS.least)) * (SPEEDS.base - SPEEDS.top);
  const bare = Array.from({ length: 34 }, (_, i) => 4 + i * 0.2).map(
    (v) => `${x(v).toFixed(1)},${y(bareHeight(v)).toFixed(1)}`,
  );
  const [slow, fast] = STUDIED;
  return (
    <svg
      viewBox={`0 0 ${SPEEDS.width} ${SPEEDS.height}`}
      role="img"
      aria-label={t("experiments.polevault.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${SPEEDS.left},${SPEEDS.top} V${SPEEDS.base} H${SPEEDS.right}`} fill="none" stroke="currentColor" />
      {[1, 2, 3, 4, 5, 6].map((m) => (
        <text key={m} x={SPEEDS.left - 5} y={y(m) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={6} y={18} fontSize={11} className="fill-current">
        {words("height")}
      </text>
      {[4, 6, 8, 10].map((v) => (
        <text key={v} x={x(v)} y={SPEEDS.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={SPEEDS.right} y={SPEEDS.base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {words("run")}
      </text>
      <polyline points={bare.join(" ")} fill="none" stroke={hue(MOTION_HUE)} strokeWidth={2.2} strokeDasharray="6 4" />
      <line
        x1={x(slow)}
        y1={y(measuredPeak(slow))}
        x2={x(fast)}
        y2={y(measuredPeak(fast))}
        stroke={hue(HEIGHT_HUE)}
        strokeWidth={3}
      />
      <circle cx={x(RECORD_RUN_M_S)} cy={y(RECORD_M)} r={4.5} fill={hue(POLE_HUE)} />
      <text x={x(7.35)} y={y(3.05)} fontSize={11} className="fill-current">
        {words("bare")}
      </text>
      <text x={x(7.2)} y={y(4.55)} fontSize={11} textAnchor="end" className="fill-current">
        {words("study")}
      </text>
      <text x={x(RECORD_RUN_M_S) - 9} y={y(RECORD_M) - 2} fontSize={11} textAnchor="end" className="fill-current">
        {words("record")}
      </text>
    </svg>
  );
}
