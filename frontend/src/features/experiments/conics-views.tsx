/**
 * The drawings of the conic sections' page: `ScreenView`, `PlanView`, `TrickView`.
 *
 * Apart from `conics-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `conics-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every place drawn is the port's (`simulate/conics.ts`): the
 * spot, the vertices, the half-axes, the foci, the spheres and the directrices.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HYPERBOLA,
  LEAST_TILT_DEG,
  MOST_TILT_DEG,
  PARABOLA,
  SCREEN_HALF_M,
  eccentricity,
  type ConicsFigures,
  type Setup,
  type Sphere,
} from "./simulate/conics";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the spot shows its distances to: both foci, or the first focus and its directrix. */
export type Show = "foci" | "directrix";

/** The spot as the page draws it: on the screen's plane, and whether on the screen itself. */
export interface SpotPlace {
  u: number;
  v: number;
  onScreen: boolean;
}

const LIGHT_HUE = 4;
const SPHERE_HUE = 2;
/** Units a metre, in both views. */
const SCALE = 100;
/** The screen from the front: 2.6 m across, the screen's 2.4 m in its middle. */
const FRONT = { size: 260, c: 130 };
/** The plan: from 0.6 m behind the laser to 2.4 m before it, 2.6 m across. */
const PLAN = { width: 300, height: 260, behind_m: 0.6, mid: 130 };
/** How far a beam that misses the screen is drawn, m: past the plan's edge. */
const BEAM_M = 5;
/** Points along the curve's glow: enough for a smooth line at the view's size. */
const CURVE_POINTS = 241;

const sx = (u: number) => FRONT.c + u * SCALE;
const sy = (v: number) => FRONT.c - v * SCALE;
const fixed = (x: number) => x.toFixed(1);

/** Past this semi-major axis, m, an ellipse is drawn by its near half alone: the
 *  rest lies metres beyond the screen, and even steps round the whole of it left
 *  the part on the screen a handful of points (a screen a hair steeper than the beam). */
const WHOLE_ELLIPSE_M = 10;

/** The curve as the turning beam draws it, from the port's figures: an ellipse
 *  round its centre, or, from the vertex nearest the laser, the vertex equation
 *  solved for `x′ = y²/(p + √(p² − (1 − ε²)·y²))`, the form that loses nothing
 *  when `1 − ε²` is all but naught (a parabola, the hyperbola's lit branch, an
 *  ellipse too long to draw whole); points past the screen are left to the clip. */
function curvePath(f: ConicsFigures): string {
  const points: [number, number][] = [];
  const share = (k: number) => k / (CURVE_POINTS - 1);
  const a = f.semi_major_m;
  if (f.kind !== PARABOLA && f.kind !== HYPERBOLA && a !== null && a <= WHOLE_ELLIPSE_M) {
    for (let k = 0; k < CURVE_POINTS; k++) {
      const t = 2 * Math.PI * share(k);
      points.push([(f.center_m ?? 0) + a * Math.cos(t), (f.semi_minor_m ?? 0) * Math.sin(t)]);
    }
  } else {
    const p = f.semi_latus_m;
    const flat = 1 - f.eccentricity * f.eccentricity;
    const most = flat > 0 ? Math.min(SCREEN_HALF_M * 1.1, p / Math.sqrt(flat)) : SCREEN_HALF_M * 1.1;
    for (let k = 0; k < CURVE_POINTS; k++) {
      const v = -most + 2 * most * share(k);
      points.push([f.near_vertex_m + (v * v) / (p + Math.sqrt(Math.max(0, p * p - flat * v * v))), v]);
    }
  }
  return `M${points.map(([u, v]) => `${fixed(sx(u))},${fixed(sy(v))}`).join("L")}`;
}

/** The screen from the front, as the laser sees it: the curve the turning beam
 *  draws, glowing, the spot now, the foci (dots) and the directrices (dashed),
 *  the axle (dotted), and from the spot the distances the reader chose. */
export function ScreenView({
  figures,
  spheres,
  spot,
  show,
}: {
  figures: ConicsFigures;
  spheres: readonly Sphere[];
  spot: SpotPlace | null;
  show: Show;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const edge = SCREEN_HALF_M * SCALE;
  const directrix = spheres[0].directrix_m;
  const trace = curvePath(figures);
  return (
    <svg
      viewBox={`0 0 ${FRONT.size} ${FRONT.size}`}
      role="img"
      aria-label={t("experiments.conics.view_screen")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={FRONT.c - edge} y={FRONT.c - edge} width={2 * edge} height={2 * edge} />
        </clipPath>
      </defs>
      <rect
        x={FRONT.c - edge}
        y={FRONT.c - edge}
        width={2 * edge}
        height={2 * edge}
        className="fill-current"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g clipPath={`url(#${clip})`}>
        <line x1={sx(0)} y1={0} x2={sx(0)} y2={FRONT.size} stroke="currentColor" strokeDasharray="1 4" />
        {spheres.map(
          (s, i) =>
            s.directrix_m !== null && (
              <line
                key={i}
                x1={sx(s.directrix_m)}
                y1={0}
                x2={sx(s.directrix_m)}
                y2={FRONT.size}
                stroke={hue(SPHERE_HUE)}
                strokeWidth={1.2}
                strokeDasharray="5 4"
              />
            ),
        )}
        <path d={trace} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={5} strokeOpacity={0.25} />
        <path d={trace} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={1.6} />
        {spot?.onScreen && <Distances spot={spot} spheres={spheres} show={show} directrix={directrix} />}
        {spheres.map((s, i) => (
          <circle key={i} cx={sx(s.focus_m)} cy={sy(0)} r={3.5} fill={hue(SPHERE_HUE)} />
        ))}
        {spot?.onScreen && (
          <>
            <circle cx={sx(spot.u)} cy={sy(spot.v)} r={9} fill={hue(LIGHT_HUE)} fillOpacity={0.3} />
            <circle cx={sx(spot.u)} cy={sy(spot.v)} r={4} fill={hue(LIGHT_HUE)} />
          </>
        )}
      </g>
    </svg>
  );
}

/** From the spot: to both foci, or to the first focus and across to its directrix. */
function Distances({
  spot,
  spheres,
  show,
  directrix,
}: {
  spot: SpotPlace;
  spheres: readonly Sphere[];
  show: Show;
  directrix: number | null;
}) {
  const foci = show === "foci" ? spheres : spheres.slice(0, 1);
  return (
    <g stroke="currentColor" strokeWidth={1.2} aria-hidden>
      {foci.map((s, i) => (
        <line key={i} x1={sx(spot.u)} y1={sy(spot.v)} x2={sx(s.focus_m)} y2={sy(0)} />
      ))}
      {show === "directrix" && directrix !== null && (
        <line x1={sx(spot.u)} y1={sy(spot.v)} x2={sx(directrix)} y2={sy(spot.v)} strokeDasharray="2 2" />
      )}
    </g>
  );
}

const px = (z: number) => (z + PLAN.behind_m) * SCALE;
const py = (x: number) => PLAN.mid - x * SCALE;
const deg = (d: number) => d * (Math.PI / 180);

/** The laser, the screen and Dandelin's spheres from above: the cone's outer
 *  beams (behind the laser, dashed, the cone's other half where a hyperbola's
 *  second sphere sits), the axis, the screen turned about its axle, the
 *  spheres with the rings where they touch the cone (dashed), the foci where
 *  they touch the screen, and the beam now, to its spot or on past the screen. */
export function PlanView({
  setup,
  spheres,
  spot,
  turn,
}: {
  setup: Setup;
  spheres: readonly Sphere[];
  spot: SpotPlace | null;
  turn: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const a = deg(setup.half_angle_deg);
  const b = deg(setup.tilt_deg);
  const d = setup.distance_m;
  /** A place on the screen, `u` from its axle, seen from above. */
  const onScreen = (u: number): [number, number] => [px(d + u * Math.cos(b)), py(u * Math.sin(b))];
  const [s0, s1] = [onScreen(-SCREEN_HALF_M), onScreen(SCREEN_HALF_M)];
  // To the spot where the beam meets the screen's plane, else on past the plan's edge.
  const end = spot ? onScreen(spot.u) : [px(BEAM_M * Math.cos(a)), py(BEAM_M * Math.sin(a) * Math.cos(turn))];
  const behind = spheres.some((s) => s.center_m < 0);
  return (
    <svg
      viewBox={`0 0 ${PLAN.width} ${PLAN.height}`}
      role="img"
      aria-label={t("experiments.conics.view_plan")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={py(0)} x2={PLAN.width} y2={py(0)} stroke="currentColor" strokeDasharray="8 3 2 3" />
      {[1, -1].map((side) => (
        <g key={side} stroke="currentColor" strokeOpacity={0.6}>
          <line x1={px(0)} y1={py(0)} x2={px(BEAM_M * Math.cos(a))} y2={py(side * BEAM_M * Math.sin(a))} />
          {behind && (
            <line
              x1={px(0)}
              y1={py(0)}
              x2={px(-BEAM_M * Math.cos(a))}
              y2={py(side * BEAM_M * Math.sin(a))}
              strokeDasharray="3 4"
            />
          )}
        </g>
      ))}
      {spheres.map((s, i) => (
        <g key={i}>
          <circle
            cx={px(s.center_m)}
            cy={py(0)}
            r={s.radius_m * SCALE}
            fill={hue(SPHERE_HUE)}
            fillOpacity={0.12}
            stroke={hue(SPHERE_HUE)}
            strokeWidth={1.2}
          />
          <line
            x1={px(s.ring_m)}
            y1={py(s.ring_radius_m)}
            x2={px(s.ring_m)}
            y2={py(-s.ring_radius_m)}
            stroke={hue(SPHERE_HUE)}
            strokeDasharray="3 2"
          />
        </g>
      ))}
      <line x1={s0[0]} y1={s0[1]} x2={s1[0]} y2={s1[1]} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle cx={px(d)} cy={py(0)} r={3} className="fill-current" />
      {spheres.map((s, i) => {
        const [x, y] = onScreen(s.focus_m);
        return <circle key={i} cx={x} cy={y} r={3.5} fill={hue(SPHERE_HUE)} stroke="white" strokeWidth={0.8} />;
      })}
      <line x1={px(0)} y1={py(0)} x2={end[0]} y2={end[1]} stroke={hue(LIGHT_HUE)} strokeWidth={2} />
      <rect x={px(0) - 16} y={py(0) - 6} width={16} height={12} rx={2} className="fill-current" />
      <text x={px(0) - 8} y={py(0) + 20} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.conics.plan.laser")}
      </text>
      <text x={s1[0]} y={s1[1] + (s1[1] < PLAN.mid ? -6 : 14)} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.conics.plan.screen")}
      </text>
    </svg>
  );
}

/** The trick's chart, in its own units. */
const CHART = { width: 320, height: 180, left: 30, right: 308, base: 150, top: 14, most: 2 };
const cx = (beta: number) =>
  CHART.left + ((beta - LEAST_TILT_DEG) / (MOST_TILT_DEG - LEAST_TILT_DEG)) * (CHART.right - CHART.left);
const cy = (e: number) => CHART.base - (Math.min(e, CHART.most) / CHART.most) * (CHART.base - CHART.top);

/** The trick: the eccentricity `cos β/cos α` against the screen's angle for
 *  the beam's angle set, the line ε = 1 where the ellipse becomes a parabola,
 *  the parabola's angle (dashed, at the beam's own) and the screen now (a dot). */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = Array.from({ length: 161 }, (_, k) => LEAST_TILT_DEG + k * 0.5)
    .map((beta) => `${fixed(cx(beta))},${fixed(cy(eccentricity({ ...setup, tilt_deg: beta })))}`)
    .join(" ");
  const k = (name: string) => t(`experiments.conics.play.kinds.${name}`);
  const now = eccentricity(setup);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.conics.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={cy(1)} x2={CHART.right} y2={cy(1)} stroke="currentColor" strokeDasharray="4 3" />
      <line
        x1={cx(setup.half_angle_deg)}
        y1={CHART.top}
        x2={cx(setup.half_angle_deg)}
        y2={CHART.base}
        stroke={hue(SPHERE_HUE)}
        strokeDasharray="4 3"
      />
      {[0, 1, 2].map((e) => (
        <text key={e} x={CHART.left - 5} y={cy(e) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {e}
        </text>
      ))}
      {[10, 30, 50, 70, 90].map((beta) => (
        <text key={beta} x={cx(beta)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${beta}°`}
        </text>
      ))}
      <polyline points={curve} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={2} />
      <circle cx={cx(setup.tilt_deg)} cy={cy(now)} r={4.5} fill={hue(LIGHT_HUE)} />
      <text x={cx(setup.half_angle_deg) + 4} y={CHART.top + 9} fontSize={9} className="fill-current">
        {k("parabola")}
      </text>
      <text x={CHART.right - 4} y={cy(1) + 14} fontSize={9} textAnchor="end" className="fill-current">
        {k("ellipse")}
      </text>
      <text x={CHART.left + 6} y={cy(1.5)} fontSize={9} className="fill-current">
        {k("hyperbola")}
      </text>
      <text x={CHART.right} y={cy(0.3)} fontSize={9} textAnchor="end" className="fill-current">
        {k("circle")}
      </text>
      <text x={CHART.left + 4} y={CHART.top - 3} fontSize={9} className="fill-current">
        {t("experiments.conics.trick.axis_e")}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.conics.trick.axis_beta")}
      </text>
    </svg>
  );
}
