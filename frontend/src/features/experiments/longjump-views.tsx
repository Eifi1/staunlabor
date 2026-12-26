/**
 * The drawings of the page of the long jump: `JumpView`, `AngleChart`, `TrickView`.
 *
 * Apart from `longjump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `longjump-sections.tsx` the text below it, `longjump-pose.ts` the jumper's joints, and this file the
 * drawings. Every distance and speed is the port's (`simulate/longjump.ts`), all to scale.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { massAt, poseAt, type Pose, type Spot } from "./longjump-pose";
import {
  ANGLE_DEG,
  ATHLETES,
  bestAngle,
  curve,
  figures,
  G_M_S2,
  type Best,
  type JumpFigures,
  type Point,
} from "./simulate/longjump";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: his own jump, the one with the speed held, his best, and the two speeds. */
const OWN_HUE = 2;
const HELD_HUE = 1;
const BEST_HUE = 3;
const AHEAD_HUE = 5;
const UP_HUE = 4;

const f1 = (v: number) => v.toFixed(1);

/** The scene: the words above, the jump in the middle, the runway, the sand and its metres below. */
const SCENE = { width: 440, height: 272, line: 50, right: 428, ground: 228 } as const;
/** How long an arrow of one metre a second is drawn. */
const SPEED_PX = 6;

/** An arrow from a point by a step, its head at the end; too short a one is not drawn. */
function Arrow({ x, y, dx, dy, stroke }: { x: number; y: number; dx: number; dy: number; stroke: string }) {
  const length = Math.hypot(dx, dy);
  if (length < 3) return null;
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

/** The jumper, limb by limb, `k` pixels a metre. */
function Jumper({ pose, k, height, place }: { pose: Pose; k: number; height: number; place: (s: Spot) => Spot }) {
  const path = (...spots: Spot[]) => spots.map((s) => place(s).map(f1).join(",")).join(" ");
  const [hx, hy] = place(pose.head);
  return (
    <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {pose.arms.map(([elbow, hand], i) => (
        <polyline key={i} points={path(pose.shoulder, elbow, hand)} strokeWidth={0.07 * k} opacity={i ? 0.55 : 1} />
      ))}
      {pose.legs.map(([knee, foot], i) => (
        <polyline key={i} points={path(pose.hip, knee, foot)} strokeWidth={0.11 * k} opacity={i ? 1 : 0.55} />
      ))}
      <polyline points={path(pose.hip, pose.shoulder)} strokeWidth={0.2 * k} />
      <circle cx={hx} cy={hy} r={0.065 * height * k} fill="currentColor" stroke="none" />
    </g>
  );
}

/** Where the sand is broken: a small flag. */
function Flag({ x, stroke }: { x: number; stroke: string }) {
  const y = SCENE.ground;
  return (
    <g>
      <line x1={x} y1={y + 6} x2={x} y2={y - 24} stroke={stroke} strokeWidth={2} />
      <polygon points={`${f1(x)},${y - 24} ${f1(x + 11)},${y - 19} ${f1(x)},${y - 14}`} fill={stroke} />
    </g>
  );
}

/** The runway with its line, the sand, and the metres from the line. */
function Ground({ k, sand }: { k: number; sand: string }) {
  const locale = useLocale();
  const { line, ground, width, right } = SCENE;
  const marks = Array.from({ length: Math.floor((right - line) / (2 * k)) + 1 }, (_, i) => 2 * i);
  return (
    <g>
      <rect x={line + k} y={ground} width={width - line - k} height={8} fill={sand} fillOpacity={0.35} />
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <rect x={line - 7} y={ground - 1} width={7} height={7} fill="currentColor" />
      {marks.map((m, i) => (
        <g key={m}>
          <line x1={line + k * m} y1={ground} x2={line + k * m} y2={ground + 11} stroke="currentColor" />
          <text x={line + k * m} y={ground + 27} fontSize={12} textAnchor="middle" className="fill-current">
            {i === marks.length - 1 ? `${formatNumber(m, 0, locale)}\u00a0m` : formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The three jumps with their distances at the left, his two speeds at the right. */
function SceneLegend({ shown, angle, best }: { shown: JumpFigures; angle: number; best: Best }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const say = (key: string, values: Record<string, string>) => t(`experiments.longjump.scene.${key}`, values);
  const deg = (v: number) => formatNumber(v, 1, locale);
  const jumps = [
    { key: "own", stroke: hue(OWN_HUE), dash: undefined, m: shown.reach_m, at: angle },
    { key: "best", stroke: hue(BEST_HUE), dash: undefined, m: best.reach_m, at: best.angle_deg },
    { key: "held", stroke: hue(HELD_HUE), dash: "7 4", m: shown.held_m, at: angle },
  ];
  const speeds = [
    { key: "ahead", stroke: hue(AHEAD_HUE), v: shown.ahead_m_s },
    { key: "up", stroke: hue(UP_HUE), v: shown.up_m_s },
  ];
  return (
    <g fontSize={12} className="fill-current">
      {jumps.map(({ key, stroke, dash, m, at }, i) => (
        <g key={key} transform={`translate(0 ${16 + 18 * i})`}>
          <line x1={8} x2={32} y1={0} y2={0} stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <text x={38} y={4} fontWeight={i === 0 ? 600 : undefined}>
            {say(key, { deg: deg(at), m: formatNumber(m, 2, locale) })}
          </text>
        </g>
      ))}
      {speeds.map(({ key, stroke, v }, i) => (
        <g key={key} transform={`translate(296 ${16 + 18 * i})`}>
          <line x1={0} x2={14} y1={0} y2={0} stroke={stroke} strokeWidth={3} />
          <text x={20} y={4}>
            {say(key, { v: formatNumber(v, 1, locale) })}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The jump from the side: the jumper on the way of his centre of mass, the way it would take with the speed held, flags
 * where the three jumps end, and his speeds ahead and upwards as he leaves the board.
 */
export function JumpView({
  shown,
  height,
  angle,
  best,
  widest,
  now,
}: {
  shown: JumpFigures;
  height: number;
  angle: number;
  best: Best;
  /** The farthest of all jumps at any angle, so that the scale stays while the angle is moved. */
  widest: number;
  now: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = (SCENE.right - SCENE.line) / (widest + 0.4);
  const place = ([x, y]: Spot): Spot => [SCENE.line + k * x, SCENE.ground - k * y];
  const drop = shown.takeoff_height_m - shown.landing_height_m;
  const way = (ahead: number, up: number) => {
    const time = (up + Math.sqrt(up * up + 2 * G_M_S2 * drop)) / G_M_S2;
    return Array.from({ length: 33 }, (_, i) =>
      place(massAt(shown, (i / 32) * time, ahead, up))
        .map(f1)
        .join(","),
    ).join(" ");
  };
  const share = shown.held_speed_m_s / shown.speed_m_s;
  const [bx, by] = place(massAt(shown, 0));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.longjump.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground k={k} sand={hue(OWN_HUE)} />
      <Flag x={place([shown.held_m, 0])[0]} stroke={hue(HELD_HUE)} />
      <Flag x={place([best.reach_m, 0])[0]} stroke={hue(BEST_HUE)} />
      <Flag x={place([shown.reach_m, 0])[0]} stroke={hue(OWN_HUE)} />
      <g fill="none" strokeWidth={2}>
        <polyline
          points={way(share * shown.ahead_m_s, share * shown.up_m_s)}
          stroke={hue(HELD_HUE)}
          strokeDasharray="7 4"
        />
        <polyline points={way(shown.ahead_m_s, shown.up_m_s)} stroke={hue(OWN_HUE)} />
      </g>
      <Jumper pose={poseAt(shown, height, now)} k={k} height={height} place={place} />
      <Arrow x={bx} y={by} dx={SPEED_PX * shown.ahead_m_s} dy={0} stroke={hue(AHEAD_HUE)} />
      <Arrow x={bx} y={by} dx={0} dy={-SPEED_PX * shown.up_m_s} stroke={hue(UP_HUE)} />
      <SceneLegend shown={shown} angle={angle} best={best} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 250, left: 34, right: 306, top: 32, base: 188 } as const;

/** How far he gets over the angle, with the speed he has there and with the speed held. */
export function AngleChart({ points, shown, angle }: { points: Point[]; shown: JumpFigures; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const high = 2 * Math.ceil(Math.max(...points.map((p) => p.held_m)) / 2);
  const x = (deg: number) => left + ((deg - ANGLE_DEG[0]) / (ANGLE_DEG[1] - ANGLE_DEG[0])) * (right - left);
  const y = (m: number) => base - (m / high) * (base - top);
  const line = (key: "reach_m" | "held_m") => points.map((p) => `${f1(x(p.angle_deg))},${f1(y(p[key]))}`).join(" ");
  const c = (key: string) => t(`experiments.longjump.chart.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.longjump.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: high / 2 + 1 }, (_, i) => 2 * i).map((m) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={m === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      {[10, 20, 30, 45].map((deg) => (
        <g key={deg}>
          <line x1={x(deg)} y1={base} x2={x(deg)} y2={base + 4} stroke="currentColor" />
          <text x={x(deg)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      <g fill="none" strokeWidth={2.4}>
        <polyline points={line("held_m")} stroke={hue(HELD_HUE)} strokeDasharray="7 4" />
        <polyline points={line("reach_m")} stroke={hue(OWN_HUE)} />
      </g>
      <circle cx={x(angle)} cy={y(shown.held_m)} r={4} fill={hue(HELD_HUE)} />
      <circle cx={x(angle)} cy={y(shown.reach_m)} r={5} fill={hue(OWN_HUE)} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {c("axis")}
        </text>
        <text x={(left + right) / 2} y={base + 34} textAnchor="middle">
          {c("foot")}
        </text>
        {(["own", "held"] as const).map((key, i) => (
          <text key={key} x={i === 0 ? 84 : 234} y={base + 54} textAnchor="middle" fontWeight={600}>
            <tspan fill={hue(key === "own" ? OWN_HUE : HELD_HUE)}>{"\u25a0 "}</tspan>
            {c(key)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The trick's drawing: the two speeds against each other, one scale both ways. */
const TRICK = { width: 320, height: 274, left: 38, base: 226, k: 24 } as const;

/** What the first jumper can do ahead and upwards at once, against the 45 degrees with his full speed. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, base, k } = TRICK;
  const x = (v: number) => left + k * v;
  const y = (v: number) => base - k * v;
  const best = bestAngle("first", 100);
  const top = figures({ athlete: "first", angle_deg: best.angle_deg, pace: 100 });
  const steep = figures({ athlete: "first", angle_deg: 45, pace: 100 });
  const usual = ATHLETES.first.usual_m_s;
  const half = usual * Math.SQRT1_2;
  const own = curve("first", 100)
    .map((p) => `${f1(x(p.ahead_m_s))},${f1(y(p.up_m_s))}`)
    .join(" ");
  const names = [
    { key: "best", at: [246, 130], anchor: "middle", deg: best.angle_deg, m: best.reach_m },
    { key: "steep", at: [118, 174], anchor: "start", deg: 45, m: steep.reach_m },
    { key: "held", at: [208, 58], anchor: "start", deg: 45, m: steep.held_m },
  ] as const;
  const dots = [
    [top.ahead_m_s, top.up_m_s, OWN_HUE],
    [steep.ahead_m_s, steep.up_m_s, OWN_HUE],
    [half, half, HELD_HUE],
  ] as const;
  const s = (key: string) => t(`experiments.longjump.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.longjump.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 2, 4, 6, 8].map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={306} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[2, 4, 6, 8, 10].map((v) => (
        <text key={v} x={x(v)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(half)} y2={y(half)} stroke="currentColor" strokeDasharray="3 3" />
      <g fill="none" strokeWidth={2.4}>
        <path
          d={`M${f1(x(usual))} ${f1(y(0))} A${f1(k * usual)} ${f1(k * usual)} 0 0 0 ${f1(x(half))} ${f1(y(half))}`}
          stroke={hue(HELD_HUE)}
          strokeDasharray="7 4"
        />
        <polyline points={own} stroke={hue(OWN_HUE)} />
      </g>
      {dots.map(([ahead, up, colour], i) => (
        <circle key={i} cx={x(ahead)} cy={y(up)} r={5} fill={hue(colour)} />
      ))}
      <g fontSize={12} className="fill-current">
        {names.map(({ key, at, anchor, deg, m }) => (
          <text key={key} x={at[0]} y={at[1]} textAnchor={anchor} fontWeight={600}>
            {`${formatNumber(deg, deg === 45 ? 0 : 1, locale)}°: ${formatNumber(m, 1, locale)}\u00a0m`}
          </text>
        ))}
        <text x={10} y={18}>
          {s("up")}
        </text>
        <text x={172} y={base + 38} textAnchor="middle">
          {s("ahead")}
        </text>
      </g>
    </svg>
  );
}
