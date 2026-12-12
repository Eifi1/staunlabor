/**
 * The drawings of the doppler exhibit's page: `RoadView`, `PitchView`.
 *
 * Apart from `doppler-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `doppler-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ROAD_M, figures, fronts, heard, positionM, windowS, type Heard, type Pass } from "./simulate/doppler";
import { VIEW_FRAME } from "./stage";

/** The road from above, at true scale: `ROAD_M` either side of the listener's
 *  foot across the width, the road `road` from the top, the listener below it. */
const SCENE = { width: 400, height: 200, margin: 10, road: 56 } as const;
const PX_PER_M = (SCENE.width - 2 * SCENE.margin) / (2 * ROAD_M);
/** How far out the fronts are drawn, m: past every corner of the scene. */
const REACH_M = 2 * ROAD_M;
/** The pitch heard over the pass. */
const PITCH = { width: 400, height: 132, left: 46, right: 392, top: 10, bottom: 104 } as const;
const PITCH_POINTS = 600;
/** The listener stands at most this far from the road, m (the drawing's height). */
export const MOST_DISTANCE_M = 100;
const CAR_HUE = 0;
const YOU_HUE = 2;
const COMING_HUE = 4;
const sceneX = (m: number) => SCENE.width / 2 + m * PX_PER_M;
const sceneY = (m: number) => SCENE.road + m * PX_PER_M;

/**
 * The road from above: the fronts in the air, the cone they touch above the
 * speed of sound, the car and the listener. Given `onDistance`, the listener is
 * taken by mouse or finger and moved away from the road or towards it.
 */
export function RoadView({ pass, t, onDistance }: { pass: Pass; t: number; onDistance?: (m: number) => void }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const clip = `${id}-scene`;
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const car = positionM(pass, t);
  const drawn = fronts(pass, t, REACH_M);
  const shown = figures(pass);
  const you = sceneY(pass.distance_m);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onDistance) return;
    onDistance(Math.round(Math.min(MOST_DISTANCE_M, Math.max(0, (p[1] - SCENE.road) / PX_PER_M))));
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  // Above the speed of sound, the cone's two edges in the plane of the drawing,
  // from the car back at its half-angle, long enough to leave the scene.
  const coneDeg = shown.cone_deg;
  const cone =
    coneDeg === null
      ? []
      : [-1, 1].map((side) => {
          const a = (coneDeg * Math.PI) / 180;
          const length = 2 * SCENE.width;
          return [sceneX(car) - length * Math.cos(a), SCENE.road + side * length * Math.sin(a)] as const;
        });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={tr("experiments.doppler.view")}
      className={`${VIEW_FRAME} ${onDistance ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) follow(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={SCENE.width} height={SCENE.height} rx={8} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={0} y={SCENE.road - 5} width={SCENE.width} height={10} fill="currentColor" fillOpacity={0.15} />
        <line
          x1={0}
          y1={SCENE.road}
          x2={SCENE.width}
          y2={SCENE.road}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="6 6"
        />
        {drawn.map(([centre, radius]) => (
          <circle
            key={centre - radius}
            cx={sceneX(centre)}
            cy={SCENE.road}
            r={radius * PX_PER_M}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.55 * (1 - radius / REACH_M)}
            strokeWidth={1}
          />
        ))}
        {cone.map(([x, y]) => (
          <line
            key={y}
            x1={sceneX(car)}
            y1={SCENE.road}
            x2={x}
            y2={y}
            stroke={hue(COMING_HUE)}
            strokeWidth={1.5}
            strokeDasharray="5 3"
          />
        ))}
        <rect x={sceneX(car) - 7} y={SCENE.road - 4} width={14} height={8} rx={2} fill={hue(CAR_HUE)} />
      </g>
      <g
        ref={onDistance ? holdTouch : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onDistance || !svg) return;
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
        className={onDistance ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
      >
        {/* A larger, unseen target around the listener, for a finger. */}
        <circle cx={sceneX(0)} cy={you} r={14} fill="transparent" />
        <circle cx={sceneX(0)} cy={you} r={5} fill={hue(YOU_HUE)} stroke="currentColor" strokeWidth={1} />
      </g>
      <text x={sceneX(0) + 9} y={Math.min(you + 4, SCENE.height - 4)} fontSize={11} fill="currentColor">
        {tr("experiments.doppler.play.you")}
      </text>
    </svg>
  );
}

/** The notes heard at `t`, as the chart's two lines take them: the one sent
 *  while the car went (or the only one), and the one sent while it came
 *  faster than sound, heard backwards. */
export function lines(pass: Pass, t: number): { going: Heard | null; coming: Heard | null } {
  const bits = heard(pass, t);
  if (bits.length === 2) return { going: bits[1], coming: bits[0] };
  return { going: bits[0] ?? null, coming: null };
}

/** The pitch chart's axes: the pass's window across, and up from below the
 *  far pitch going to above the far pitch coming, at most three times the horn's. */
function pitchAxes(pass: Pass) {
  const [start, end] = windowS(pass);
  const shown = figures(pass);
  const lo = Math.min(shown.recede_hz, pass.tone_hz) * 0.85;
  const hi = Math.min(3 * pass.tone_hz, Math.max(shown.approach_hz ?? 3 * pass.tone_hz, pass.tone_hz) * 1.08);
  return {
    start,
    end,
    hi,
    x: (s: number) => PITCH.left + ((PITCH.right - PITCH.left) * (s - start)) / (end - start),
    // Held just above the top, so a pitch without bound at a cone draws no line miles off.
    y: (hz: number) => PITCH.bottom - ((PITCH.bottom - PITCH.top) * (Math.min(hz, hi * 1.05) - lo)) / (hi - lo),
  };
}

/** The two lines of the pitch over the pass, each broken where nothing is heard. */
function pitchPaths(pass: Pass): { going: string; coming: string } {
  const { start, end, x, y } = pitchAxes(pass);
  const going: string[] = [];
  const coming: string[] = [];
  let wasGoing = false;
  let wasComing = false;
  for (let k = 0; k <= PITCH_POINTS; k++) {
    const s = start + ((end - start) * k) / PITCH_POINTS;
    const now = lines(pass, s);
    if (now.going) going.push(`${wasGoing ? "L" : "M"} ${x(s)} ${y(now.going.hz)}`);
    if (now.coming) coming.push(`${wasComing ? "L" : "M"} ${x(s)} ${y(now.coming.hz)}`);
    wasGoing = now.going !== null;
    wasComing = now.coming !== null;
  }
  return { going: going.join(" "), coming: coming.join(" ") };
}

/** The pitch the listener hears over the pass, now marked; the horn's own dashed. */
export function PitchView({ pass, t }: { pass: Pass; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const clip = `${id}-pitch`;
  const { start, end, hi, x, y } = pitchAxes(pass);
  const paths = useMemo(() => pitchPaths(pass), [pass]);
  const label = (hz: number) => `${formatNumber(hz, 0, locale)} Hz`;
  return (
    <svg
      viewBox={`0 0 ${PITCH.width} ${PITCH.height}`}
      role="img"
      aria-label={tr("experiments.doppler.pitch_view")}
      className={VIEW_FRAME}
    >
      <clipPath id={clip}>
        <rect x={PITCH.left} y={PITCH.top} width={PITCH.right - PITCH.left} height={PITCH.bottom - PITCH.top} />
      </clipPath>
      <line
        x1={PITCH.left}
        y1={PITCH.bottom}
        x2={PITCH.right}
        y2={PITCH.bottom}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <line
        x1={PITCH.left}
        y1={y(pass.tone_hz)}
        x2={PITCH.right}
        y2={y(pass.tone_hz)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {start < 0 && end > 0 && (
        <line
          x1={x(0)}
          y1={PITCH.top}
          x2={x(0)}
          y2={PITCH.bottom}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="2 3"
        />
      )}
      <g clipPath={`url(#${clip})`}>
        <path d={paths.coming} fill="none" stroke={hue(COMING_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
        <path d={paths.going} fill="none" stroke={hue(CAR_HUE)} strokeWidth={1.8} />
      </g>
      {t >= start && t <= end && (
        <line x1={x(t)} y1={PITCH.top} x2={x(t)} y2={PITCH.bottom} stroke="currentColor" strokeWidth={1.5} />
      )}
      <text x={PITCH.left - 4} y={y(pass.tone_hz) + 4} fontSize={10} fill="currentColor" textAnchor="end">
        {label(pass.tone_hz)}
      </text>
      <text x={PITCH.left - 4} y={PITCH.top + 8} fontSize={10} fill="currentColor" textAnchor="end">
        {label(hi)}
      </text>
      <text x={PITCH.left} y={PITCH.height - 12} fontSize={10} fill="currentColor">
        {`${formatNumber(start, 1, locale)} s`}
      </text>
      {start < 0 && end > 0 && (
        <text x={x(0)} y={PITCH.height - 12} fontSize={10} fill="currentColor" textAnchor="middle">
          {tr("experiments.doppler.play.passes")}
        </text>
      )}
      <text x={PITCH.right} y={PITCH.height - 12} fontSize={10} fill="currentColor" textAnchor="end">
        {`${formatNumber(end, 1, locale)} s`}
      </text>
    </svg>
  );
}
