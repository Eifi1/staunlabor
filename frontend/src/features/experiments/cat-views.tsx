/**
 * The drawings of the cat that turns as it falls: `SceneView` (the cat from the
 * side as it falls, and from the front along its line, with its legs, the bend
 * and the two halves' angular momenta) and `TrickView` (one round's turn over
 * the bend, for the cat, the astronaut and halves with α = 1).
 *
 * Apart from `cat-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cat-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/cat.ts`); the head, the ears and the tail are the drawing's own,
 * the model's halves are bare cylinders.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ASTRONAUT_SLENDER,
  CAT_SLENDER,
  heightM,
  lengthM,
  momentum,
  pose,
  turnPerRoundDeg,
  weightless,
  type CatFigures,
  type Fall,
  type Pose,
  type State,
  type Vector,
} from "./simulate/cat";
import { degrees } from "./simulate/python";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the side on the left with its floor, where the cat's middle
 *  is let go and where it stands on landing; the front on the right. */
const SCENE = { width: 400, height: 300, floor: 270, hand: 84, landed: 226, sideX: 126, frontX: 318, frontY: 150 };
/** How long the drawn body is, px, whatever its size; the front view's reach. */
const BODY_PX = 104;
const FRONT_PX = 62;
/** The side view's camera: turned 28° about the vertical and looking 16° down. */
const YAW = (28 * Math.PI) / 180;
const PITCH = (16 * Math.PI) / 180;
const FRONT_HUE = 0;
const BACK_HUE = 3;
const TURN_HUE = 2;

type Point = [number, number, number];

const add = (a: Vector, b: Vector, k = 1): Vector => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];

/** A point of the body seen from the side: screen x, y and its depth (larger is further). */
function side(p: Vector, cx: number, cy: number, k: number): Point {
  const x1 = p[0] * Math.cos(YAW) - p[1] * Math.sin(YAW);
  const y1 = p[0] * Math.sin(YAW) + p[1] * Math.cos(YAW);
  return [cx + k * x1, cy - k * (p[2] * Math.cos(PITCH) + y1 * Math.sin(PITCH)), y1 * Math.cos(PITCH)];
}

/** A point seen from the front, along the cat's line: right is y, up is z. */
const front = (p: Vector, k: number): Point => [SCENE.frontX + k * p[1], SCENE.frontY - k * p[2], -p[0]];

interface Half {
  key: "front" | "back";
  joint: Vector;
  tip: Vector;
  legs: Vector;
  axis: Vector;
  color: string;
}

/** Both halves from the pose: joint to tip, their legs and their axes out of the joint. */
function halves(fall: Fall, p: Pose, colors: [string, string]): Half[] {
  const h = lengthM(fall) / 2;
  return [
    {
      key: "back",
      joint: p.joint,
      tip: add(p.joint, p.back_axis, h),
      legs: p.back_legs,
      axis: p.back_axis,
      color: colors[1],
    },
    {
      key: "front",
      joint: p.joint,
      tip: add(p.joint, p.front_axis, h),
      legs: p.front_legs,
      axis: p.front_axis,
      color: colors[0],
    },
  ];
}

/** One half as a capsule `px` thick each side, its two legs, and at its end the head or the tail. */
function HalfDrawn({ half, fall, at, px }: { half: Half; fall: Fall; at: (p: Vector) => Point; px: number }) {
  const h = lengthM(fall) / 2;
  const r = h / (2 * fall.slender);
  const [j, t] = [at(half.joint), at(half.tip)];
  const legs = [0.35, 0.8].map((share) => {
    const root = add(add(half.joint, half.axis, share * h), half.legs, r);
    return [at(root), at(add(root, half.legs, 0.4 * h))] as const;
  });
  const end = at(add(half.tip, half.axis, 0.7 * r));
  const cat = fall.body === "cat";
  const tail = at(add(add(half.tip, half.axis, 0.9 * h), half.legs, -0.3 * h));
  return (
    <g stroke={half.color} strokeLinecap="round" fill="none">
      {legs.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={Math.max(2, px * 0.45)} />
      ))}
      <line x1={j[0]} y1={j[1]} x2={t[0]} y2={t[1]} strokeWidth={Math.max(4, 2 * px)} strokeOpacity={0.85} />
      {half.key === "front" && (
        <circle cx={end[0]} cy={end[1]} r={Math.max(3, px * (cat ? 0.9 : 0.8))} fill={half.color} />
      )}
      {half.key === "back" && cat && (
        <path d={`M${t[0]},${t[1]} Q${end[0]},${end[1]} ${tail[0]},${tail[1]}`} strokeWidth={Math.max(1.5, px * 0.3)} />
      )}
    </g>
  );
}

/** The cat from the side, its middle falling from the hand's height to where it stands on the floor; the astronaut floating. */
function SidePanel({ fall, now, colors }: { fall: Fall; now: State; colors: [string, string] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const k = BODY_PX / lengthM(fall);
  const float = weightless(fall);
  // The drawn body keeps its size, so the drop is drawn to its own scale: from the hand to the landing.
  const yOf = (m: number) => SCENE.landed - (m / fall.drop_m) * (SCENE.landed - SCENE.hand);
  const cy = float ? SCENE.frontY + 10 : yOf(heightM(fall, now.t_s));
  const at = (p: Vector) => side(p, SCENE.sideX, cy, k);
  const parts = halves(fall, pose(fall, now), colors).sort((a, b) => at(b.tip)[2] - at(a.tip)[2]);
  const ticks = [0, fall.drop_m / 2, fall.drop_m];
  return (
    <g>
      <text x={SCENE.sideX} y={14} fontSize={10} textAnchor="middle" className="fill-current">
        {t(float ? "experiments.cat.scene.weightless" : "experiments.cat.scene.side")}
      </text>
      {!float && (
        <g>
          <line x1={4} y1={SCENE.floor} x2={238} y2={SCENE.floor} stroke="currentColor" strokeWidth={1.5} />
          <line x1={34} y1={SCENE.hand} x2={34} y2={SCENE.landed} stroke="currentColor" strokeOpacity={0.4} />
          {ticks.map((m) => (
            <g key={m}>
              <line x1={30} y1={yOf(m)} x2={38} y2={yOf(m)} stroke="currentColor" strokeOpacity={0.6} />
              <text x={27} y={yOf(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
                {formatNumber(100 * m, 1, locale)}
              </text>
            </g>
          ))}
          <text x={6} y={SCENE.height - 8} fontSize={9} className="fill-current">
            {t("experiments.cat.scene.height")}
          </text>
        </g>
      )}
      {parts.map((half) => (
        <HalfDrawn key={half.key} half={half} fall={fall} at={at} px={(k * lengthM(fall)) / (4 * fall.slender)} />
      ))}
    </g>
  );
}

/** An arrow from the front view's middle along `v` (y, z), `size` px long. */
function Arrow({ v, size, color, label }: { v: Vector; size: number; color: string; label: string }) {
  const length = Math.hypot(v[1], v[2]);
  if (length === 0 || size < 2) return null;
  const [ux, uy] = [v[1] / length, -v[2] / length];
  const [x, y] = [SCENE.frontX + size * ux, SCENE.frontY + size * uy];
  const head = `${x},${y} ${x - 7 * ux + 3.5 * uy},${y - 7 * uy - 3.5 * ux} ${x - 7 * ux - 3.5 * uy},${y - 7 * uy + 3.5 * ux}`;
  return (
    <g stroke={color} fill={color}>
      <line x1={SCENE.frontX} y1={SCENE.frontY} x2={x} y2={y} strokeWidth={2} />
      <polygon points={head} strokeWidth={0} />
      <text x={x + 16 * ux} y={y + 16 * uy + 3} fontSize={9} textAnchor="middle" strokeWidth={0}>
        {label}
      </text>
    </g>
  );
}

/** The cat from the front, along its line: the halves, their legs, how far it has turned, and the angular momenta. */
function FrontPanel({
  fall,
  now,
  shown,
  colors,
}: {
  fall: Fall;
  now: State;
  shown: CatFigures;
  colors: [string, string];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const h = lengthM(fall) / 2;
  const k = FRONT_PX / (h + h / (2 * fall.slender));
  const at = (p: Vector) => front(p, k);
  const parts = halves(fall, pose(fall, now), colors);
  const turn = degrees(now.turn_rad);
  const arc = Array.from({ length: 41 }, (_, i) => {
    const a = (now.turn_rad * i) / 40;
    return `${SCENE.frontX - 78 * Math.sin(a)},${SCENE.frontY - 78 * Math.cos(a)}`;
  }).join(" ");
  const l = momentum(fall, now);
  const size = shown.peak_momentum > 0 ? (54 * Math.hypot(...l)) / shown.peak_momentum : 0;
  return (
    <g>
      <text x={SCENE.frontX} y={14} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.cat.scene.front")}
      </text>
      <circle cx={SCENE.frontX} cy={SCENE.frontY} r={78} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      <polyline points={arc} fill="none" stroke={hue(TURN_HUE)} strokeWidth={3} strokeOpacity={0.7} />
      {parts.map((half) => (
        <HalfDrawn key={half.key} half={half} fall={fall} at={at} px={(k * lengthM(fall)) / (4 * fall.slender)} />
      ))}
      <Arrow v={l} size={size} color={colors[0]} label={t("experiments.cat.scene.front_half")} />
      <Arrow v={[-l[0], -l[1], -l[2]]} size={size} color={colors[1]} label={t("experiments.cat.scene.back_half")} />
      <circle cx={SCENE.frontX} cy={SCENE.frontY} r={2.5} className="fill-current" />
      <text x={SCENE.frontX} y={SCENE.frontY + 102} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.cat.scene.sum")}
      </text>
      <text x={SCENE.frontX} y={SCENE.height - 8} fontSize={11} textAnchor="middle" fill={hue(TURN_HUE)}>
        {t("experiments.cat.scene.turn", { turn: formatNumber(turn, 1, locale) })}
      </text>
    </g>
  );
}

/**
 * The cat from the side as it falls past its height in centimetres to the
 * floor (the astronaut floating), and from the front along its line: its two
 * halves (the front one with the head, the back one with the tail), their
 * legs, the arc it has turned through from belly up, and the two halves'
 * angular momenta, as long as each other and opposite.
 */
export function SceneView({ fall, now, shown }: { fall: Fall; now: State; shown: CatFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const colors: [string, string] = [hue(FRONT_HUE), hue(BACK_HUE)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cat.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SidePanel fall={fall} now={now} colors={colors} />
      <line x1={240} y1={24} x2={240} y2={SCENE.height - 24} stroke="currentColor" strokeOpacity={0.2} />
      <FrontPanel fall={fall} now={now} shown={shown} colors={colors} />
    </svg>
  );
}

/** The trick's frame in its own units, and its bends, °. */
const TRICK = { width: 320, height: 220, left: 40, right: 300, top: 16, base: 186 };
const MOST_BEND = 120;
const SPHERE_SLENDER = Math.sqrt(3) / 2;

/**
 * The trick: how far one round of the bend turns the body, over the bend, for
 * the cat's halves (twice as long as thick), the astronaut's (three times) and
 * halves with α = 1, whose turn is the solid angle of their cone; the half
 * turn dashed, the setting now a dot.
 */
export function TrickView({ fall }: { fall: Fall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (b: number) => TRICK.left + (b / MOST_BEND) * (TRICK.right - TRICK.left);
  const yOf = (d: number) => TRICK.base - (Math.min(d, 360) / 360) * (TRICK.base - TRICK.top);
  const curves = [
    { key: "cat", slender: CAT_SLENDER, color: hue(FRONT_HUE) },
    { key: "astronaut", slender: ASTRONAUT_SLENDER, color: hue(BACK_HUE) },
    { key: "sphere", slender: SPHERE_SLENDER, color: hue(TURN_HUE) },
  ].map((c) => {
    const points = Array.from({ length: 61 }, (_, i) => {
      const b = (MOST_BEND * i) / 60;
      return [b, turnPerRoundDeg({ ...fall, slender: c.slender, bend_deg: b })] as const;
    });
    return { ...c, points };
  });
  const now = turnPerRoundDeg(fall);
  const bend = Math.min(fall.bend_deg, MOST_BEND);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.cat.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={yOf(180)} x2={TRICK.right} y2={yOf(180)} stroke="currentColor" strokeDasharray="4 4" />
      <text x={TRICK.left + 4} y={yOf(180) - 4} fontSize={9} className="fill-current">
        {t("experiments.cat.trick.half")}
      </text>
      {[0, 90, 180, 270, 360].map((d) => (
        <text key={d} x={TRICK.left - 4} y={yOf(d) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      {[0, 30, 60, 90, 120].map((b) => (
        <text key={b} x={xOf(b)} y={TRICK.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(b, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.cat.trick.axis_b")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.cat.trick.axis_t")}
      </text>
      {curves.map((c, i) => (
        <g key={c.key}>
          <polyline
            points={c.points.map(([b, d]) => `${xOf(b).toFixed(1)},${yOf(d).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={c.color}
            strokeWidth={2}
          />
          <text x={TRICK.right - 4} y={yOf(75 - 25 * i)} fontSize={9} textAnchor="end" fill={c.color}>
            {t(`experiments.cat.trick.${c.key}`)}
          </text>
        </g>
      ))}
      <circle cx={xOf(bend)} cy={yOf(now)} r={4} className="fill-current" />
      <text x={xOf(bend) + 6} y={yOf(now) + 12} fontSize={9} className="fill-current">
        {t("experiments.cat.trick.now", { turn: formatNumber(now, 1, locale) })}
      </text>
    </svg>
  );
}
