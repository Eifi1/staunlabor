/**
 * The drawings of the moon exhibit's page: `WalkerView`.
 *
 * Apart from `moon-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `moon-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { flight, type Stride, type Walker } from "./simulate/moon";
import { VIEW_FRAME } from "./stage";

/** The view: its size, where the ground runs, the margin at the top, and where
 *  the walker's hip stands across it (the ground moves under it). */
const VIEW = { width: 320, height: 200, ground: 184, top: 8, hip: 112 } as const;
/** The view shows at least this much height, m, and more when a jump needs it. */
const MIN_SPAN_M = 2.3;
/** The figure, in legs: hip to the top of the head. */
const BODY_LEGS = 0.84;

export const CHOICES = ["earth", "moon", "mars", "own"] as const;
export type Choice = (typeof CHOICES)[number];

export const TRAIL_HUE = 2;

/** Where the walker is: its stance foot and the hip along the ground, the
 *  hip's height, the leg's angle walking or the time into a stride or a jump,
 *  which leg stands, and what it has left behind. */
export interface Motion {
  gait: Stride["gait"];
  jumping: boolean;
  foot: number;
  angle: number;
  t: number;
  right: boolean;
  x: number;
  y: number;
  trail: [number, number][];
  prints: number[];
}

type Point = [number, number];

/** Where the feet are, m: the stance foot (if one is down) and the other. */
function feet(m: Motion, w: Walker, s: Stride): { stance: Point; swing: Point } {
  const leg = w.leg_m;
  if (m.jumping) {
    const lift = m.y - leg;
    return { stance: [m.x - 0.06 * leg, lift], swing: [m.x + 0.06 * leg, lift] };
  }
  if (s.gait === "walk") {
    const share = (m.angle + s.sweep_rad) / (2 * s.sweep_rad);
    return {
      stance: [m.foot, 0],
      swing: [m.foot - s.length_m + 2 * s.length_m * share, 0.1 * leg * Math.sin(Math.PI * share)],
    };
  }
  // Running: the free foot passes under the body to land a stride on; the
  // stance foot, once off, trails to where the next free foot starts.
  const period = s.contact_s + s.flight_s;
  const q = m.t / period;
  const reach = leg * Math.sin(s.sweep_rad);
  const touch = leg * Math.cos(s.sweep_rad);
  const trailing: Point = [-1.6 * reach, -0.75 * touch];
  const under: Point = [-0.2 * leg, -0.55 * leg];
  const landing: Point = [reach, -touch];
  const bezier = (u: number): Point => [
    (1 - u) * (1 - u) * trailing[0] + 2 * u * (1 - u) * under[0] + u * u * landing[0],
    (1 - u) * (1 - u) * trailing[1] + 2 * u * (1 - u) * under[1] + u * u * landing[1],
  ];
  const free = bezier(q);
  let stance: Point;
  if (m.t < s.contact_s) stance = [m.foot, 0];
  else {
    const u = (m.t - s.contact_s) / s.flight_s;
    stance = [m.x + (-reach + u * (trailing[0] + reach)), m.y + (-touch + u * (trailing[1] + touch))];
  }
  return { stance, swing: [m.x + free[0], m.y + free[1]] };
}

/** A leg from the hip to the foot, its knee bent forward where the foot is
 *  nearer than the leg is long: thigh and shin half the leg each. */
function knee(hip: Point, foot: Point, leg: number): Point {
  const dx = foot[0] - hip[0];
  const dy = foot[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), leg);
  const ux = dx / (d || 1);
  const uy = dy / (d || 1);
  const out = Math.sqrt(Math.max(0, (leg / 2) ** 2 - (d / 2) ** 2));
  return [hip[0] + (ux * d) / 2 - uy * out, hip[1] + (uy * d) / 2 + ux * out];
}

/** The walker from the side: the ground with its marks and footprints, the
 *  hip's path behind it, the stick figure, the world and, in a jump, its top. */
export function WalkerView({ w, m, s, choice }: { w: Walker; m: Motion; s: Stride; choice: Choice }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const leg = w.leg_m;
  const [jumpHeight] = flight(w.jump_m_s, w.gravity_m_s2);
  const span = Math.max(MIN_SPAN_M, (1 + BODY_LEGS) * leg + jumpHeight + 0.3);
  const k = (VIEW.ground - VIEW.top) / span;
  const px = (x: number) => VIEW.hip + (x - m.x) * k;
  const py = (y: number) => VIEW.ground - y * k;
  const at = ([x, y]: Point) => `${px(x)},${py(y)}`;

  const hip: Point = [m.x, m.y];
  const lean = s.gait === "run" && !m.jumping ? 0.12 : 0.03;
  const shoulder: Point = [m.x + 0.56 * leg * Math.sin(lean), m.y + 0.56 * leg * Math.cos(lean)];
  const head: Point = [shoulder[0] + 0.16 * leg * Math.sin(lean), shoulder[1] + 0.17 * leg];
  const { stance, swing } = feet(m, w, s);
  // The arms swing against the legs: the stance leg's side forward as the
  // other leg reaches ahead; in a jump both are raised forward.
  const phase = s.gait === "walk" ? m.angle / s.sweep_rad : Math.sin((2 * Math.PI * m.t) / (s.contact_s + s.flight_s));
  const bend = s.gait === "run" && !m.jumping ? 1.3 : 0.25;
  /** `stanceSide` +1 for the arm on the stance leg's side, −1 for the other. */
  const arm = (stanceSide: number): [Point, Point] => {
    const a = m.jumping ? 0.9 : 0.45 * phase * stanceSide;
    const elbow: Point = [shoulder[0] + 0.34 * leg * Math.sin(a), shoulder[1] - 0.34 * leg * Math.cos(a)];
    const b = a + bend;
    return [elbow, [elbow[0] + 0.3 * leg * Math.sin(b), elbow[1] - 0.3 * leg * Math.cos(b)]];
  };
  const near = m.right ? stance : swing;
  const far = m.right ? swing : stance;
  const limb = (from: Point, mid: Point, to: Point) => `M${at(from)} L${at(mid)} L${at(to)}`;

  const marks: number[] = [];
  const left = m.x - VIEW.hip / k;
  const right = m.x + (VIEW.width - VIEW.hip) / k;
  for (let i = Math.ceil(left / 0.5); i * 0.5 <= right; i++) marks.push(i * 0.5);
  const trail = m.trail.map((p) => at(p)).join(" ");
  const g = formatNumber(w.gravity_m_s2, 2, locale);

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.moon.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      <rect
        x={0}
        y={VIEW.ground}
        width={VIEW.width}
        height={VIEW.height - VIEW.ground}
        fill="currentColor"
        opacity={0.12}
      />
      <line x1={0} y1={VIEW.ground} x2={VIEW.width} y2={VIEW.ground} stroke="currentColor" strokeWidth={1.2} />
      {marks.map((x) => (
        <line key={x} x1={px(x)} y1={VIEW.ground} x2={px(x)} y2={VIEW.ground + 5} stroke="currentColor" opacity={0.5} />
      ))}
      {m.prints.map((x, i) => (
        <ellipse
          key={`${i}-${x}`}
          cx={px(x)}
          cy={VIEW.ground + 2}
          rx={0.06 * leg * k}
          ry={1.6}
          fill="currentColor"
          opacity={0.35}
        />
      ))}
      <text x={8} y={VIEW.top + 10} fontSize={10} fill="currentColor">
        {t("experiments.moon.view_world", { world: t(`experiments.moon.worlds.${choice}`), g })}
      </text>
      {m.jumping && (
        <g>
          <line
            x1={8}
            y1={py(leg + jumpHeight)}
            x2={VIEW.width - 8}
            y2={py(leg + jumpHeight)}
            stroke="currentColor"
            strokeDasharray="3 3"
            opacity={0.7}
          />
          <text x={VIEW.width - 8} y={py(leg + jumpHeight) - 3} fontSize={10} fill="currentColor" textAnchor="end">
            {t("experiments.moon.view_jump", { height: formatNumber(jumpHeight * 100, 0, locale) })}
          </text>
        </g>
      )}
      {trail && <polyline points={trail} fill="none" stroke={hue(TRAIL_HUE)} strokeWidth={2} strokeLinejoin="round" />}
      <g className="text-primary" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={limb(hip, knee(hip, far, leg), far)} strokeWidth={3} opacity={0.45} />
        <path d={limb(shoulder, ...arm(m.right ? -1 : 1))} strokeWidth={2.5} opacity={0.45} />
        <line x1={px(hip[0])} y1={py(hip[1])} x2={px(shoulder[0])} y2={py(shoulder[1])} strokeWidth={3.5} />
        <circle cx={px(head[0])} cy={py(head[1])} r={0.11 * leg * k} strokeWidth={2.5} />
        <path d={limb(hip, knee(hip, near, leg), near)} strokeWidth={3} />
        <path d={limb(shoulder, ...arm(m.right ? 1 : -1))} strokeWidth={2.5} />
        <circle cx={px(hip[0])} cy={py(hip[1])} r={2.5} fill={hue(TRAIL_HUE)} stroke="none" />
      </g>
    </svg>
  );
}
