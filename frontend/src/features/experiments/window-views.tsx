/**
 * The drawings of the window exhibit's page: `SectionView`, `UpView`.
 *
 * Apart from `window-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `window-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  WAVELENGTHS_NM,
  css,
  lamp,
  linearRgb,
  onScreen,
  seen as seenColour,
  tristimulus,
  type Rgb,
} from "./simulate/colour";
import { TO_DEG, TO_RAD } from "./simulate/python";
import { EYE_GAP_M, figures, looking, seenDeg, through, transmitted, type Pool } from "./simulate/window";

/** The scene's own colours, both themes alike: air, water, the pool's bottom,
 *  the sky's light, the mirror's lines and the ink on the water. */
const AIR = "#bcdcf2";
const WATER = "#0f3a5c";
const DEEP = "#092a44";
const FLOOR = "#24585e";
const LIGHT = "#fff1a8";
const SUN = "#ffd54a";
const MIRROR = "#7fd3c8";
const INK = "#e6edf5";
const DARK_INK = "#0b2236";
/** The cross-section: its width in the picture's units, half the surface it
 *  shows, the air above it and the ground below the bottom, m. */
const SECTION = { width: 400, half_m: 6.5, air_m: 1.6, below_m: 0.25 } as const;
/** The sky's rays drawn, degrees above the horizon (both sides), and the sun's. */
const SKY_RAYS = [0, 15, 30, 45, 60, 75] as const;
const SUN_DEG = 30;
/** The longest a ray in the air is drawn, m. */
const AIR_RAY_M = 2.5;
/** Where the eye's depth is marked, px from the drawing's left edge. */
const DEPTH_MARK_PX = 14;
/** The view looking up: its size, and the radius of looking level (90° from the vertical), px. */
const UP = { size: 240, c: 120, r: 112 } as const;
/** The rings of the sky drawn in the view, degrees above the horizon. */
const RINGS = [15, 30, 45, 60, 75] as const;
/** The bottom's lines in the mirror, every metre out from below the eye, as far as this: further
 *  out they crowd towards looking level, and forty of them read as one bright band. */
const FLOOR_LINES_M = 12;
/** The sky's light: daylight, a glowing body at this temperature, as white as the screen's white. */
const DAYLIGHT_K = 6500;
const DAYLIGHT = lamp(DAYLIGHT_K);
const DAYLIGHT_WHITE = linearRgb(tristimulus(DAYLIGHT));
/** The sky as bright as the screen's white, and the bottom as the mirror shows it, in the screen's linear light. */
const SKY_LEVEL = 0.95;
const BOTTOM: Rgb = [0.012, 0.06, 0.07];
/** The depth slider's step, m, and the index's ends. */
export const DEPTH_STEP_M = 0.05;

type Point = readonly [number, number];

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The light reaching the eye looking `seen` degrees from the vertical, in the
 *  screen's linear light: the sky's daylight, colour by colour as much as the
 *  surface lets in (none beyond that colour's rim), and the bottom as much as
 *  the surface reflects of it. */
function lightAt(pool: Pool, seen: number): Rgb {
  const factors = WAVELENGTHS_NM.map((nm) => through(pool, nm, seen));
  const sky = seenColour(DAYLIGHT, factors, DAYLIGHT_WHITE);
  const reflected = 1 - factors.reduce((sum, f) => sum + f, 0) / factors.length;
  return [0, 1, 2].map((k) => SKY_LEVEL * sky[k] + BOTTOM[k] * reflected) as Rgb;
}

export const colourAt = (pool: Pool, seen: number) => css(onScreen(lightAt(pool, seen)));

/** The angles the view's gradient is coloured at: coarse in the middle, fine across the rim. */
function gradientAngles(pool: Pool): number[] {
  const f = figures(pool);
  const from = Math.max(0, f.blue_rim_deg - 3);
  const to = Math.min(89.9, f.red_rim_deg + 0.6);
  const out: number[] = [];
  for (let a = 0; a < from; a += 3) out.push(a);
  for (let k = 0; k <= 72; k++) out.push(from + ((to - from) * k) / 72);
  out.push(89.9);
  return out;
}

/**
 * The pool in section: the air above, the water, the bottom; the sky's rays
 * bent at the surface towards the eye (as bright as the light they let in),
 * the sun's among them, and the eye's lines beyond the rim reflected down to
 * the bottom. The window on the surface bright, the mirror round it. Given
 * `onPool`, the eye is taken by mouse or finger and moved up and down.
 */
export function SectionView({ pool, onPool }: { pool: Pool; onPool?: (next: Pool) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [held, setHeld] = useState(false);
  const grabbing = useRef(false);
  const scale = SECTION.width / (2 * SECTION.half_m);
  const height = scale * (SECTION.air_m + pool.bottom_m + SECTION.below_m);
  const at = (x: number, y: number): Point => [SECTION.width / 2 + scale * x, scale * (SECTION.air_m - y)];
  const f = figures(pool);
  const eye = at(0, -pool.eye_m);
  const rim = f.critical_deg;
  const [wl] = at(-f.radius_m, 0);
  const [wr, surface] = at(f.radius_m, 0);
  const rays = SKY_RAYS.flatMap((elevation) =>
    [1, -1].map((side) => {
      const seen = seenDeg(pool.index, elevation);
      const x = side * pool.eye_m * Math.tan(seen * TO_RAD);
      const length = elevation > 0 ? Math.min(AIR_RAY_M, SECTION.air_m / Math.sin(elevation * TO_RAD)) : AIR_RAY_M;
      const from = at(x + side * length * Math.cos(elevation * TO_RAD), length * Math.sin(elevation * TO_RAD));
      return {
        key: `${elevation}${side}`,
        from,
        hit: at(x, 0),
        light: transmitted(pool.index, elevation),
        sun: elevation === SUN_DEG && side === 1,
      };
    }),
  );
  // The sun stands where its ray in the air starts.
  const sunFrom = rays.filter((r) => r.sun).map((r) => r.from)[0];
  const mirrors = [1, 2, 3].flatMap((k) =>
    [1, -1].map((side) => {
      const sight = looking(pool, rim + ((90 - rim) * k) / 4);
      return {
        key: `${k}${side}`,
        hit: at(side * sight.surface_m, 0),
        floor: at(side * (sight.bottom_m ?? 0), -pool.bottom_m),
      };
    }),
  );
  const ticks = Array.from({ length: 2 * Math.floor(SECTION.half_m) + 1 }, (_, i) => i - Math.floor(SECTION.half_m));
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onPool) return;
    const depth = Math.round((p[1] / scale - SECTION.air_m) / DEPTH_STEP_M) * DEPTH_STEP_M;
    onPool({ ...pool, eye_m: clamp(depth, EYE_GAP_M, pool.bottom_m - EYE_GAP_M) });
  };
  const release = () => {
    grabbing.current = false;
    setHeld(false);
  };
  const start = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onPool || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = true;
    setHeld(true);
    follow(svg, e.clientX, e.clientY);
  };
  const [, floorY] = at(0, -pool.bottom_m);
  return (
    <svg
      viewBox={`0 0 ${SECTION.width} ${height.toFixed(1)}`}
      role="img"
      aria-label={t("experiments.window.section_view")}
      className={`w-full rounded-lg border border-subtle ${onPool ? "select-none" : ""}`}
      style={{ background: AIR }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="window-section-room">
          <rect width={SECTION.width} height={height} />
        </clipPath>
        <linearGradient id="window-section-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={WATER} />
          <stop offset="100%" stopColor={DEEP} />
        </linearGradient>
      </defs>
      <g clipPath="url(#window-section-room)">
        {/* The water and the bottom, its metres marked. */}
        <rect x={0} y={surface} width={SECTION.width} height={floorY - surface} fill="url(#window-section-water)" />
        <rect x={0} y={floorY} width={SECTION.width} height={height - floorY} fill={FLOOR} />
        {ticks.map((m) => {
          const [x] = at(m, 0);
          return <line key={m} x1={x} y1={floorY} x2={x} y2={floorY + 5} stroke={INK} strokeOpacity={0.6} />;
        })}
        {/* The eye's lines beyond the rim: reflected wholly, down to the bottom. */}
        {mirrors.map((m) => (
          <polyline
            key={m.key}
            points={`${eye.join(",")} ${m.hit.join(",")} ${m.floor.join(",")}`}
            fill="none"
            stroke={MIRROR}
            strokeOpacity={0.7}
            strokeWidth={1.2}
            strokeDasharray="5 3"
            strokeLinejoin="round"
          />
        ))}
        {/* The sky's rays, bent at the surface towards the eye, as bright as the light they let in. */}
        {rays.map((r) => (
          <g key={r.key} fill="none" stroke={r.sun ? SUN : LIGHT} strokeWidth={r.sun ? 2 : 1.3}>
            <line
              x1={r.from[0]}
              y1={r.from[1]}
              x2={r.hit[0]}
              y2={r.hit[1]}
              stroke={r.sun ? SUN : DARK_INK}
              strokeOpacity={r.sun ? 1 : 0.45}
            />
            <line
              x1={r.hit[0]}
              y1={r.hit[1]}
              x2={eye[0]}
              y2={eye[1]}
              strokeOpacity={0.2 + 0.8 * r.light}
              strokeDasharray={r.light === 0 ? "3 3" : undefined}
            />
          </g>
        ))}
        <circle cx={sunFrom[0]} cy={sunFrom[1]} r={9} fill={SUN} />
        {/* The surface: the window bright, the mirror round it. */}
        <line x1={0} y1={surface} x2={wl} y2={surface} stroke={MIRROR} strokeWidth={3} />
        <line x1={wr} y1={surface} x2={SECTION.width} y2={surface} stroke={MIRROR} strokeWidth={3} />
        <line x1={wl} y1={surface} x2={wr} y2={surface} stroke={LIGHT} strokeWidth={4} />
        {/* The eye, and its depth at the drawing's left edge, clear of the rays. */}
        <line x1={DEPTH_MARK_PX} y1={surface} x2={DEPTH_MARK_PX} y2={eye[1]} stroke={INK} strokeOpacity={0.7} />
        <line
          x1={DEPTH_MARK_PX}
          y1={eye[1]}
          x2={eye[0] - 14}
          y2={eye[1]}
          stroke={INK}
          strokeOpacity={0.4}
          strokeDasharray="2 3"
        />
        <text
          x={DEPTH_MARK_PX + 5}
          y={(surface + eye[1]) / 2 + 4}
          fontSize={11}
          fill={INK}
          stroke={WATER}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {`${formatNumber(pool.eye_m, 2, locale)} m`}
        </text>
        <g
          ref={onPool ? holdTouch : undefined}
          className={onPool ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={start}
        >
          <circle cx={eye[0]} cy={eye[1]} r={18} fill="transparent" />
          <ellipse cx={eye[0]} cy={eye[1]} rx={10} ry={6} fill={INK} stroke={DARK_INK} />
          <circle cx={eye[0]} cy={eye[1] - 1.5} r={3} fill={DARK_INK} />
        </g>
      </g>
    </svg>
  );
}

/**
 * Looking straight up, the eye's whole half of the world drawn so that equal
 * angles from the vertical are equal distances from the middle: the window of
 * sky in the middle with rings every 15° of the sky's elevation, squeezing
 * towards the rim, the sun, and the mirror round it with the bottom's lines.
 */
export function UpView({ pool }: { pool: Pool }) {
  const { t } = useTranslation();
  const f = figures(pool);
  const px = (deg: number) => (deg / 90) * UP.r;
  const stops = useMemo(
    () => gradientAngles(pool).map((angle) => ({ offset: angle / 90, colour: colourAt(pool, angle) })),
    [pool],
  );
  const lines = Array.from({ length: FLOOR_LINES_M }, (_, i) => i + 1)
    .map((m) => Math.atan(m / (pool.eye_m + pool.bottom_m)) * TO_DEG)
    .filter((deg) => deg > f.critical_deg && deg < 89);
  const sun = px(seenDeg(pool.index, SUN_DEG));
  return (
    <svg
      viewBox={`0 0 ${UP.size} ${UP.size}`}
      role="img"
      aria-label={t("experiments.window.up_view")}
      className="mx-auto w-full max-w-xs"
    >
      <defs>
        <radialGradient id="window-up-light" gradientUnits="userSpaceOnUse" cx={UP.c} cy={UP.c} r={UP.r}>
          {stops.map((s, i) => (
            <stop key={i} offset={s.offset} stopColor={s.colour} />
          ))}
        </radialGradient>
      </defs>
      <circle cx={UP.c} cy={UP.c} r={UP.r} fill="url(#window-up-light)" stroke={DARK_INK} strokeOpacity={0.5} />
      {lines.map((deg) => (
        <circle
          key={deg}
          cx={UP.c}
          cy={UP.c}
          r={px(deg)}
          fill="none"
          stroke={MIRROR}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      {RINGS.map((elevation) => (
        <g key={elevation}>
          <circle
            cx={UP.c}
            cy={UP.c}
            r={px(seenDeg(pool.index, elevation))}
            fill="none"
            stroke={DARK_INK}
            strokeOpacity={0.3}
            strokeDasharray="2 3"
          />
          {elevation % 30 === 0 && (
            <text
              x={UP.c - px(seenDeg(pool.index, elevation)) + 3}
              y={UP.c + 4}
              fontSize={9}
              fill={DARK_INK}
              fillOpacity={0.7}
            >
              {`${elevation}°`}
            </text>
          )}
        </g>
      ))}
      <circle cx={UP.c + sun} cy={UP.c} r={6} fill={SUN} />
      <circle cx={UP.c} cy={UP.c} r={px(f.critical_deg)} fill="none" stroke={DARK_INK} strokeOpacity={0.6} />
    </svg>
  );
}
