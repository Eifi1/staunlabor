/**
 * The drawings of the ship exhibit's page: `BasinView`.
 *
 * Apart from `ship-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `ship-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  KEEL_M,
  MAST_M,
  buoyancyCentre,
  gravityM,
  rightingArmM,
  section,
  underWater,
  type Hull,
  type Point,
  type Weight,
} from "./simulate/ship";
import { VIEW_FRAME } from "./stage";

/** The drawing, in centimetres: G stays at the middle, the water's surface across it. */
const VIEW = { left: -42, width: 84, top: 0, height: 84, surface: 42 } as const;
const WATER_HUE = 2;
export const HULL_HUE = 0;
const B_HUE = 2;
export const G_HUE = 4;

/** The heel folded into (−180°, 180°]. */
export const folded = (phi: number) => Math.atan2(Math.sin(phi), Math.cos(phi));
export const deg = (rad: number) => (rad * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;

/** A point of the hull's own `(y, z)`, m, in the drawing's centimetres, the
 *  hull heeled by `phi` about `K`, G at the middle and the water at its line. */
function placer(hull: Hull, weight: Weight, phi: number, level: number) {
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const kg = gravityM(hull, weight);
  const gy = kg * s;
  return ([y, z]: Point): Point => {
    const across = y * c + z * s - gy;
    const up = -y * s + z * c - level;
    return [across * 100, VIEW.surface - up * 100];
  };
}

/** The waterline's level with the hull heeled about `K`: the height of the
 *  under-water part's highest corner, read off the clipped section. */
function levelOf(under: readonly Point[], phi: number): number {
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  return Math.max(...under.map(([y, z]) => -y * s + z * c));
}

export function BasinView({
  hull,
  weight,
  phi,
  onTilt,
  onLetGo,
  onKey,
}: {
  hull: Hull;
  weight: Weight;
  phi: number;
  onTilt?: (phi: number) => void;
  onLetGo?: () => void;
  onKey?: (event: KeyboardEvent<SVGElement>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement | null>(null);
  const grab = useRef<{ pointer: number; phi: number } | null>(null);
  const under = underWater(hull, weight, phi);
  const at = placer(hull, weight, phi, levelOf(under, phi));
  const outline = section(hull).map(at);
  const kg = gravityM(hull, weight);
  const [gx, gy] = at([0, kg]);
  const [bx, by] = at(buoyancyCentre(hull, weight, phi));
  const arm = rightingArmM(hull, weight, phi);
  const mast = [at([0, hull.depth_m]), at([0, MAST_M])];
  const keel = [at([0, 0]), at([0, KEEL_M])];
  const [wx, wy] = at([0, weight.height_m]);
  const path = (points: readonly Point[]) => `M ${points.map(([x, y]) => `${x} ${y}`).join(" L ")} Z`;
  // The pointer's angle round G, measured from straight up, clockwise as the
  // drawing heels to starboard.
  const angleAt = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    return p ? Math.atan2(p[0] - gx, gy - p[1]) : null;
  };
  const heelDeg = deg(folded(phi));
  return (
    <svg
      ref={svg}
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      role={onTilt ? "group" : "img"}
      aria-label={t("experiments.ship.view")}
      className={`${VIEW_FRAME} ${onTilt ? "select-none" : ""}`}
      onPointerMove={(e) => {
        const g = grab.current;
        const angle = angleAt(e);
        if (!g || angle === null || !onTilt) return;
        onTilt(g.phi + angle - g.pointer);
      }}
      onPointerUp={() => {
        if (grab.current) onLetGo?.();
        grab.current = null;
      }}
      onPointerCancel={() => {
        if (grab.current) onLetGo?.();
        grab.current = null;
      }}
    >
      <rect
        x={VIEW.left}
        y={VIEW.surface}
        width={VIEW.width}
        height={VIEW.height - VIEW.surface}
        fill={hue(WATER_HUE)}
        fillOpacity={0.18}
      />
      <line x1={VIEW.left} y1={VIEW.surface} x2={VIEW.left + VIEW.width} y2={VIEW.surface} stroke={hue(WATER_HUE)} />
      {/* The keel and the mast the weight slides along, thin: their volume is left out. */}
      <line x1={keel[0][0]} y1={keel[0][1]} x2={keel[1][0]} y2={keel[1][1]} stroke="currentColor" strokeWidth={1.6} />
      <line x1={mast[0][0]} y1={mast[0][1]} x2={mast[1][0]} y2={mast[1][1]} stroke="currentColor" strokeWidth={0.8} />
      <path d={path(outline)} fill={hue(HULL_HUE)} fillOpacity={0.12} stroke="currentColor" strokeWidth={1} />
      {/* What is under water: its centre is B. */}
      <path d={path(under.map(at))} fill={hue(WATER_HUE)} fillOpacity={0.35} stroke="none" />
      {/* The weight, a block on the mast or the keel. */}
      <rect x={wx - 2.2} y={wy - 2.2} width={4.4} height={4.4} rx={0.6} className="fill-current text-primary" />
      {/* The two lines of action, buoyancy up through B, weight down through G,
          and the arm between them. */}
      <line x1={bx} y1={by} x2={bx} y2={by - 22} stroke={hue(B_HUE)} strokeWidth={0.8} />
      <line x1={gx} y1={gy} x2={gx} y2={gy + 22} stroke={hue(G_HUE)} strokeWidth={0.8} />
      <path d={`M ${bx} ${by - 22} l -1.5 3 l 3 0 z`} fill={hue(B_HUE)} />
      <path d={`M ${gx} ${gy + 22} l -1.5 -3 l 3 0 z`} fill={hue(G_HUE)} />
      {Math.abs(arm) > 0.001 && (
        <line x1={gx} y1={gy} x2={bx} y2={gy} stroke="currentColor" strokeWidth={1.4} strokeDasharray="1.5 1" />
      )}
      <circle cx={gx} cy={gy} r={1.6} fill={hue(G_HUE)} />
      <circle cx={bx} cy={by} r={1.6} fill={hue(B_HUE)} />
      <text x={gx - 2.5} y={gy - 1.5} fontSize={4} textAnchor="end" fill="currentColor">
        G
      </text>
      <text x={bx + 2.5} y={by + 4.5} fontSize={4} fill="currentColor">
        B
      </text>
      <text x={VIEW.left + 2} y={VIEW.top + 6} fontSize={4} fill="currentColor">
        {`${formatNumber(heelDeg, 0, locale)}°`}
      </text>
      {onTilt && (
        // The hand: the whole hull and some water round it, unseen.
        <circle
          cx={gx}
          cy={gy}
          r={26}
          fill="transparent"
          tabIndex={0}
          role="slider"
          aria-label={t("experiments.ship.play.tilt")}
          aria-valuemin={-180}
          aria-valuemax={180}
          aria-valuenow={Math.round(heelDeg)}
          aria-valuetext={`${formatNumber(heelDeg, 0, locale)}°`}
          className="cursor-grab outline-none focus-visible:stroke-current"
          ref={holdTouch}
          onKeyDown={onKey}
          onKeyUp={(e) => {
            if (e.key.startsWith("Arrow")) onLetGo?.();
          }}
          onPointerDown={(e) => {
            const angle = angleAt(e);
            if (angle === null) return;
            e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
            grab.current = { pointer: angle, phi };
            onTilt(phi);
          }}
        />
      )}
    </svg>
  );
}
