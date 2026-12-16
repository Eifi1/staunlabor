/**
 * The drawings of the fire whirl's page: `SideView`, the tower of slats from
 * the side with the flame in it, and `TopView`, the ring from above with the
 * air's spiral way in.
 *
 * Apart from `tornado-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `tornado-sections.tsx`
 * the text below it, and this file the drawings. The flame's heights and the
 * spiral are the port's; the flame's flicker and twist are drawn, not computed.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { CORE_M, RING_M, SLATS, TOWER_M, figures, inflowTurnRad, type Whirl } from "./simulate/tornado";
import { STAGE, VIEW_FRAME } from "./stage";

/** The side view: the tower 0.9 m tall at 300 units a metre, its floor and axis. */
const SIDE = { width: 206, height: 316, floor: 296, cx: 150, scale: 300 } as const;
/** The scale's axis at the left, and where the plain flame's label ends. */
const AXIS_X = 39;
/** The top view: the ring's radius 100 units, round the centre. */
const TOP = { size: 240, c: 120, ring: 100 } as const;
/** A slat's width across, m, and how many points a flame's edge has. */
const SLAT_M = 0.045;
const EDGE = 28;
/** The spirals drawn, the dots on each, and how long a dot takes to the core, s. */
const SPIRALS = 8;
const DOTS = 2;
const DOT_PERIOD_S = 3;
/** The scale's marks at the left, m. */
const MARKS = [0, 0.3, 0.6, 0.9] as const;
/** The flame's colours, from its foot to its tip (a flame's, in light and dark alike). */
const FLAME = ["#fde047", "#fb923c", "#dc2626"] as const;

const rad = (deg: number) => (deg * Math.PI) / 180;
const yOf = (m: number) => SIDE.floor - m * SIDE.scale;

/** A length as the page writes it at the table's scale: centimetres. */
export function cmText(m: number, locale: string): string {
  return `${formatNumber(m * 100, 0, locale)} cm`;
}

/**
 * A flame's outline, `height` m tall on a foot `half` m wide either side: it
 * narrows to its tip, its edges ripple upwards and its top flickers with the
 * clock. Drawn, not computed: only the height is the model's.
 */
function flamePath(height: number, half: number, clock: number, flicker: number): string {
  const top = height * (1 + flicker * Math.sin(11 * clock) * 0.5 + flicker * Math.sin(17 * clock + 1) * 0.3);
  const side = (sign: number) =>
    Array.from({ length: EDGE + 1 }, (_, k) => {
      const s = sign > 0 ? k / EDGE : 1 - k / EDGE;
      const width = half * (1 - s) ** 0.55 * (1 + 0.18 * s * Math.sin(14 * s - 9 * clock));
      const sway = flicker * 0.4 * half * s * s * Math.sin(5 * clock + 3 * s);
      return [SIDE.cx + (sway + sign * width) * SIDE.scale, yOf(s * top)] as const;
    });
  const points = [...side(-1), ...side(1)];
  return `${points.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")} Z`;
}

/** The whirl's twist: lines winding up the column, turning with the clock. */
function twistPath(height: number, half: number, clock: number, phase: number): string {
  return Array.from({ length: EDGE + 1 }, (_, k) => {
    const s = k / EDGE;
    const x = SIDE.cx + half * (1 - s) ** 0.55 * Math.sin(10 * s - 6 * clock + phase) * SIDE.scale;
    return `${k ? "L" : "M"}${x.toFixed(1)} ${yOf(s * height).toFixed(1)}`;
  }).join(" ");
}

/** The slats round the ring seen from the side: each a strip from the floor to
 *  the top, as wide as it shows when turned by `angle` from the radius. */
function slatStrips(angle: number, front: boolean): { x: number; w: number; key: number }[] {
  return Array.from({ length: SLATS }, (_, k) => {
    const theta = (2 * Math.PI * (k + 0.5)) / SLATS;
    if (Math.cos(theta) >= 0 !== front) return null;
    const middle = RING_M * Math.sin(theta) * SIDE.scale;
    const span = (SLAT_M / 2) * Math.sin(theta - rad(angle)) * SIDE.scale;
    const x = SIDE.cx + middle - Math.abs(span);
    return { x, w: Math.max(1.2, 2 * Math.abs(span)), key: k };
  }).filter((s): s is { x: number; w: number; key: number } => s !== null);
}

function Slats({ angle, front }: { angle: number; front: boolean }) {
  const top = yOf(TOWER_M);
  return (
    <g fill="currentColor" fillOpacity={front ? 0.28 : 0.12}>
      {slatStrips(angle, front).map((s) => (
        <rect key={s.key} x={s.x} y={top} width={s.w} height={SIDE.floor - top} />
      ))}
    </g>
  );
}

/** The scale at the left: 0, 30, 60 and 90 cm. */
function Scale() {
  const locale = useLocale();
  return (
    <g fontSize={10} fill="currentColor" textAnchor="end">
      {MARKS.map((m) => (
        <g key={m}>
          <line x1={AXIS_X - 6} x2={AXIS_X} y1={yOf(m)} y2={yOf(m)} stroke="currentColor" />
          <text x={AXIS_X - 9} y={yOf(m) + 3}>
            {cmText(m, locale)}
          </text>
        </g>
      ))}
      <line x1={AXIS_X} x2={AXIS_X} y1={yOf(0)} y2={yOf(TOWER_M)} stroke="currentColor" strokeOpacity={0.5} />
    </g>
  );
}

/**
 * The tower from the side: the slats behind and before the flame, the flame
 * as tall as the port says (the whirl's law, or the plain flame where the
 * swirl is too weak), and the plain flame's height dashed across.
 */
export function SideView({ whirl, clock }: { whirl: Whirl; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const f = figures(whirl);
  const whirling = f.law_m > f.plain_m;
  const half = whirling ? CORE_M : CORE_M * 1.6;
  const rx = RING_M * SIDE.scale;
  return (
    <svg
      viewBox={`0 0 ${SIDE.width} ${SIDE.height}`}
      role="img"
      aria-label={t("experiments.tornado.play.side_view", {
        angle: formatNumber(whirl.angle_deg, 0, locale),
        plain: cmText(f.plain_m, locale),
      })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <linearGradient id={`${id}-flame`} x1="0" x2="0" y1="1" y2="0">
          {FLAME.map((color, k) => (
            <stop key={color} offset={k / (FLAME.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <ellipse cx={SIDE.cx} cy={yOf(TOWER_M)} rx={rx} ry={7} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <Slats angle={whirl.angle_deg} front={false} />
      <path d={flamePath(f.flame_m, half, clock, whirling ? 0.025 : 0.08)} fill={`url(#${id}-flame)`} opacity={0.9} />
      {whirling &&
        [0, Math.PI].map((phase) => (
          <path
            key={phase}
            d={twistPath(f.flame_m * 0.92, half * 0.8, clock, phase)}
            fill="none"
            stroke="#fef9c3"
            strokeWidth={1}
            strokeOpacity={0.7}
          />
        ))}
      <Slats angle={whirl.angle_deg} front />
      <ellipse cx={SIDE.cx} cy={SIDE.floor} rx={rx} ry={7} fill="none" stroke="currentColor" />
      <rect x={SIDE.cx - 9} y={SIDE.floor - 3} width={18} height={5} rx={1} fill="currentColor" />
      <line
        x1={AXIS_X}
        x2={SIDE.cx + rx}
        y1={yOf(f.plain_m)}
        y2={yOf(f.plain_m)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {/* Left of the tower: on a phone the docked top view covers the right. */}
      <g fontSize={8} fill="currentColor" textAnchor="end">
        <text x={SIDE.cx - rx - 4} y={yOf(f.plain_m) - 3}>
          {t("experiments.tornado.play.plain_label")}
        </text>
        <text x={SIDE.cx - rx - 4} y={yOf(f.plain_m) + 9}>
          {cmText(f.plain_m, locale)}
        </text>
      </g>
      <Scale />
    </svg>
  );
}

/** A point of the top view at the radius `r` m and the angle `phi`. */
const at = (r: number, phi: number) =>
  [TOP.c + (r / RING_M) * TOP.ring * Math.cos(phi), TOP.c - (r / RING_M) * TOP.ring * Math.sin(phi)] as const;

/** The radius a dot has reached `share` of its way in: even steps in ln r. */
const radiusAt = (share: number) => RING_M * (CORE_M / RING_M) ** share;

/** One spiral of the air's way from the slats to the core, starting at `phi0`. */
function spiralPath(angle: number, phi0: number): string {
  return Array.from({ length: EDGE + 1 }, (_, k) => {
    const r = radiusAt(k / EDGE);
    const [x, y] = at(r, phi0 + inflowTurnRad(angle, r));
    return `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
}

/**
 * The ring from above: the slats turned by the angle from the radius, the
 * air's logarithmic spirals from between them to the core (the port's
 * `inflowTurnRad`), dots running in along them (drawn), the core as wide as
 * the burner, dashed.
 */
export function TopView({ whirl, clock }: { whirl: Whirl; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const angle = whirl.angle_deg;
  const core = (CORE_M / RING_M) * TOP.ring;
  return (
    <svg
      viewBox={`0 0 ${TOP.size} ${TOP.size}`}
      role="img"
      aria-label={t("experiments.tornado.play.top_view", { angle: formatNumber(angle, 0, locale) })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <circle cx={TOP.c} cy={TOP.c} r={TOP.ring} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      {Array.from({ length: SLATS }, (_, k) => {
        // Along the air it lets in: the radius turned back by the angle.
        const theta = (2 * Math.PI * k) / SLATS;
        const [x, y] = at(RING_M, theta);
        const half = ((SLAT_M / 2) * TOP.ring) / RING_M;
        const [dx, dy] = [half * Math.cos(theta - rad(angle)), half * Math.sin(theta - rad(angle))];
        return <line key={k} x1={x - dx} y1={y + dy} x2={x + dx} y2={y - dy} stroke="currentColor" strokeWidth={3} />;
      })}
      <g fill="none" stroke="#fb923c" strokeOpacity={0.75} strokeWidth={1.3}>
        {Array.from({ length: SPIRALS }, (_, k) => (
          <path key={k} d={spiralPath(angle, (2 * Math.PI * (k + 0.5)) / SPIRALS + Math.PI / SLATS)} />
        ))}
      </g>
      <g fill="#ea580c">
        {Array.from({ length: SPIRALS * DOTS }, (_, k) => {
          const share = (clock / DOT_PERIOD_S + (k % DOTS) / DOTS) % 1;
          const r = radiusAt(share);
          const phi0 = (2 * Math.PI * (Math.floor(k / DOTS) + 0.5)) / SPIRALS + Math.PI / SLATS;
          const [x, y] = at(r, phi0 + inflowTurnRad(angle, r));
          return <circle key={k} cx={x} cy={y} r={2.4} />;
        })}
      </g>
      <circle
        cx={TOP.c}
        cy={TOP.c}
        r={core}
        fill="#fde047"
        fillOpacity={0.6}
        stroke="currentColor"
        strokeDasharray="3 2"
      />
      <text x={TOP.c} y={TOP.c + core + 12} fontSize={10} fill="currentColor" textAnchor="middle">
        {t("experiments.tornado.play.core_label")}
      </text>
    </svg>
  );
}
