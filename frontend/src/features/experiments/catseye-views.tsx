/**
 * The drawings of the corner reflector's page: `CornerView`, `ApertureView`, `SpotsView`, `EfficiencyChart`.
 *
 * Apart from `catseye-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `catseye-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/catseye.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ACROSS_U,
  ACROSS_V,
  AXIS,
  CIRCLE_R,
  efficiencyOf,
  FRONT_H,
  insideDir,
  KINDS,
  lampDir,
  outline,
  rayPath,
  returned,
  tirLimitDeg,
  type Beam,
  type CatseyeFigures,
  type Corner,
  type KindName,
  type Point,
  type RayPath,
  type Vec,
} from "./simulate/catseye";
import { STAGE, VIEW_FRAME } from "./stage";

const RAY_HUE = 0;
const BACK_HUE = 2;
const KIND_HUES: Record<KindName, number> = { mirrors: 0, prism: 2, moon: 4 };
const KIND_ORDER: KindName[] = ["mirrors", "prism", "moon"];

/** Where the drawing's viewer stands, and the screen's right and up from there. */
const unit3 = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** 20° off the corner's axis, sideways, so the light's way in and out is drawn long and no mirror edge-on. */
const VIEW_OFF = (20 * Math.PI) / 180;
const FROM = unit3(
  [0, 1, 2].map(
    (i) => Math.cos(VIEW_OFF) * AXIS[i] + (Math.sin(VIEW_OFF) * [-1, 1, 0][i]) / Math.SQRT2,
  ) as unknown as Vec,
);
const RIGHT = unit3([-FROM[1], FROM[0], 0]);
const UP: Vec = [
  FROM[1] * RIGHT[2] - FROM[2] * RIGHT[1],
  FROM[2] * RIGHT[0] - FROM[0] * RIGHT[2],
  FROM[0] * RIGHT[1] - FROM[1] * RIGHT[0],
];
const dot3 = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The scene in its own units: 150 px to the box's edge, the vertex at (cx, cy). */
const SCENE = { width: 360, height: 260, scale: 120, cx: 232, cy: 150 };
/** How far the drawing carries a ray beyond the engine's ends, before it comes and after it leaves. */
const REACH = 2.2;
const toScreen = (p: Vec): [number, number] => [
  SCENE.cx + SCENE.scale * dot3(p, RIGHT),
  SCENE.cy - SCENE.scale * dot3(p, UP),
];
const pathOf = (points: Vec[], close = false) =>
  points
    .map((p, k) => {
      const [x, y] = toScreen(p);
      return `${k === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ") + (close ? " Z" : "");

/** The three mirrors: squares of the box's corner, or the triangles of a prism's. */
function faces(kind: KindName): Vec[][] {
  const square = KINDS[kind].shape === "square";
  return [0, 1, 2].map((i) => {
    const a: Vec = [i === 1 ? 1 : 0, i === 2 ? 1 : 0, i === 0 ? 1 : 0];
    const b: Vec = [i === 2 ? 1 : 0, i === 0 ? 1 : 0, i === 1 ? 1 : 0];
    const corner: Vec = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    return square ? [[0, 0, 0], a, corner, b] : [[0, 0, 0], a, b];
  });
}

/** A prism's front face: its triangle, or the round opening in it. */
function frontFace(kind: KindName): Vec[] {
  if (KINDS[kind].shape === "triangle") {
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  }
  return Array.from({ length: 48 }, (_, k) => {
    const a = (2 * Math.PI * k) / 48;
    const c = Math.cos(a) * CIRCLE_R;
    const s = Math.sin(a) * CIRCLE_R;
    return [0, 1, 2].map((i) => FRONT_H * AXIS[i] + c * ACROSS_U[i] + s * ACROSS_V[i]) as unknown as Vec;
  });
}

/** A ray's path carried on: back towards the lamp before it starts, and on after it ends. */
function stretched(points: Vec[]): Vec[] {
  if (points.length < 2) return points;
  const along = (a: Vec, b: Vec, k: number): Vec => [
    b[0] + k * (b[0] - a[0]),
    b[1] + k * (b[1] - a[1]),
    b[2] + k * (b[2] - a[2]),
  ];
  const unitAway = (a: Vec, b: Vec) => REACH / Math.max(1e-9, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const [first, second] = points;
  const [before, last] = points.slice(-2);
  return [along(second, first, unitAway(second, first)), ...points, along(before, last, unitAway(before, last))];
}

/** The drawing's fan of rays: seven across the opening, along the lamp's tilt, a hair off the edges. */
function fan(corner: Corner) {
  const d = insideDir(corner);
  if (d === null) return [];
  const a = (corner.turn_deg * Math.PI) / 180;
  const along: Point = [Math.cos(a), Math.sin(a)];
  const reach = Math.max(...outline(corner.kind, d).map(([x, y]) => Math.abs(x * along[0] + y * along[1])));
  return [-3, -2, -1, 0, 1, 2, 3].map((k) => {
    const r = (k / 3) * 0.92 * reach;
    return rayPath(corner, r * along[0] - 0.013 * along[1], r * along[1] + 0.013 * along[0]);
  });
}

/**
 * The corner from a little to the side of its axis: three mirrors at right
 * angles (the floor and two walls of a box's corner, or a prism's three faces
 * with its front face dashed), the lamp, and seven rays from it across the
 * opening, mirror by mirror; those that meet all three go back towards the
 * lamp, the others leave faded after one or two.
 */
export function CornerView({ corner }: { corner: Corner }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rays = fan(corner);
  const solid = KINDS[corner.kind].index !== 1;
  const lamp = lampAt(rays, lampDir(corner.tilt_deg, corner.turn_deg));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.catseye.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Mirrors kind={corner.kind} />
      {solid && (
        <path
          d={pathOf(frontFace(corner.kind), true)}
          fill={hue(BACK_HUE)}
          fillOpacity={0.08}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      {rays.map((ray, k) => {
        const drawn = stretched(ray.points);
        // The way back from the last mirror (and, from a prism, its front face) on.
        const out = drawn.slice(drawn.length - (solid ? 4 : 3));
        return ray.back ? (
          <g key={k}>
            <path
              d={pathOf(drawn.slice(0, drawn.length - (solid ? 3 : 2)))}
              fill="none"
              stroke={hue(RAY_HUE)}
              strokeWidth={1.5}
            />
            <path d={pathOf(out)} fill="none" stroke={hue(BACK_HUE)} strokeWidth={1.8} strokeDasharray="5 3" />
          </g>
        ) : (
          <path key={k} d={pathOf(drawn)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.1} />
        );
      })}
      <circle cx={lamp[0]} cy={lamp[1]} r={9} fill={hue(RAY_HUE)} fillOpacity={0.85} />
      <text x={lamp[0]} y={lamp[1] - 13} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.catseye.play.lamp")}
      </text>
    </svg>
  );
}

/** The three mirrors, the floor lighter than the walls, their creases from the vertex drawn strong, each numbered. */
function Mirrors({ kind }: { kind: KindName }) {
  const shades = [0.22, 0.16, 0.08];
  return (
    <g>
      {faces(kind).map((face, i) => {
        const [x, y] = toScreen(
          [0, 1, 2].map((c) => face.reduce((sum, p) => sum + p[c], 0) / face.length) as unknown as Vec,
        );
        return (
          <g key={i}>
            <path
              d={pathOf(face, true)}
              className="fill-current"
              fillOpacity={shades[i]}
              stroke="currentColor"
              strokeWidth={0.8}
            />
            <text x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          </g>
        );
      })}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={pathOf([[0, 0, 0], [0, 1, 2].map((c) => (c === i ? 1 : 0)) as unknown as Vec])}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

/** Where the lamp is drawn: from the middle of the rays' starts towards the lamp, at the frame's edge. */
function lampAt(rays: RayPath[], s: Vec): [number, number] {
  const starts = rays.filter((ray) => ray.points.length > 0).map((ray) => toScreen(ray.points[0]));
  if (starts.length === 0) return [SCENE.width / 2, 16];
  const from: [number, number] = [
    starts.reduce((sum, p) => sum + p[0], 0) / starts.length,
    starts.reduce((sum, p) => sum + p[1], 0) / starts.length,
  ];
  const dx = dot3(s, RIGHT);
  const dy = -dot3(s, UP);
  const edge = 18;
  const tx = dx > 1e-9 ? (SCENE.width - edge - from[0]) / dx : dx < -1e-9 ? (edge - from[0]) / dx : Infinity;
  const ty = dy > 1e-9 ? (SCENE.height - edge - from[1]) / dy : dy < -1e-9 ? (edge - from[1]) / dy : Infinity;
  const k = Math.max(0, Math.min(tx, ty, 10 * SCENE.width));
  return [from[0] + k * dx, from[1] + k * dy];
}

const APERTURE = { size: 220, half: 110 };

/**
 * The opening as the light sees it, carried along the light to a plane across
 * the axis through the vertex: its outline, the same outline turned half round
 * the vertex (dashed), and where the two overlap, the part that returns light,
 * cut by three lines into the six orders in which a ray meets the mirrors.
 */
export function ApertureView({ corner, shown }: { corner: Corner; shown: CatseyeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clipId = useId();
  const d = insideDir(corner);
  const shape = d === null ? [] : outline(corner.kind, d);
  const back = returned(corner.kind, d);
  const reach = Math.max(0.9, ...shape.map(([x, y]) => Math.hypot(x, y)));
  const k = (APERTURE.half - 10) / reach;
  const pts = (poly: readonly Point[], turn = 1) =>
    poly
      .map(([x, y]) => `${(APERTURE.half + turn * k * x).toFixed(1)},${(APERTURE.half - turn * k * y).toFixed(1)}`)
      .join(" ");
  const lines =
    d === null
      ? []
      : [
          [0, 1],
          [1, 2],
          [0, 2],
        ].map(([i, j]) => {
          const a = ACROSS_U[j] / -d[j] - ACROSS_U[i] / -d[i];
          const b = ACROSS_V[j] / -d[j] - ACROSS_V[i] / -d[i];
          const l = Math.hypot(a, b) || 1;
          return [(b / l) * 2 * reach, (-a / l) * 2 * reach];
        });
  return (
    <svg
      viewBox={`0 0 ${APERTURE.size} ${APERTURE.size}`}
      role="img"
      aria-label={t("experiments.catseye.view_aperture")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <defs>
        <clipPath id={clipId}>
          <polygon points={pts(back)} />
        </clipPath>
      </defs>
      <polygon points={pts(shape, -1)} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <polygon points={pts(shape)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {back.length > 2 && <polygon points={pts(back)} fill={hue(RAY_HUE)} fillOpacity={0.35} />}
      <g clipPath={`url(#${clipId})`}>
        {lines.map(([x, y], n) => (
          <line
            key={n}
            x1={APERTURE.half - k * x}
            y1={APERTURE.half + k * y}
            x2={APERTURE.half + k * x}
            y2={APERTURE.half - k * y}
            stroke={hue(RAY_HUE)}
            strokeWidth={1}
          />
        ))}
      </g>
      <circle cx={APERTURE.half} cy={APERTURE.half} r={2.5} className="fill-current" />
      <text x={8} y={16} fontSize={12} className="fill-current">
        {`η = ${formatNumber(100 * shown.efficiency, 1, locale)} %`}
      </text>
    </svg>
  );
}

/** A length with the unit that suits it: mm, cm, m or km. */
export function lengthText(m: number, locale: string): string {
  if (m >= 1000) return `${formatNumber(m / 1000, 1, locale)} km`;
  if (m >= 0.1) return `${formatNumber(m, 2, locale)} m`;
  if (m >= 0.01) return `${formatNumber(m * 100, 1, locale)} cm`;
  return `${formatNumber(m * 1000, 2, locale)} mm`;
}

const SPOTS = { size: 220, half: 110 };

/**
 * Around the lamp, at the lamp's distance, as the reflector sends it back: the
 * lamp in the middle, the driver's eye above it, the diffraction disc of the
 * whole opening, and the six beams (with an angle error) on their ring.
 */
export function SpotsView({ corner, shown, beams }: { corner: Corner; shown: CatseyeFigures; beams: Beam[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const moon = corner.kind === "moon";
  const eye = moon ? 0 : corner.eye_m;
  const reach = Math.max(eye * 1.35, shown.ring_m * 1.35, (shown.airy_m / 2) * 1.5, 0.05);
  const k = (SPOTS.half - 16) / reach;
  const spot = Math.max(2.5, (k * shown.airy_m) / 2);
  return (
    <svg
      viewBox={`0 0 ${SPOTS.size} ${SPOTS.size}`}
      role="img"
      aria-label={t("experiments.catseye.view_spots")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      {shown.ring_m > 0 && (
        <circle
          cx={SPOTS.half}
          cy={SPOTS.half}
          r={k * shown.ring_m}
          fill="none"
          stroke="currentColor"
          strokeDasharray="3 3"
        />
      )}
      {shown.ring_m === 0 && <circle cx={SPOTS.half} cy={SPOTS.half} r={spot} fill={hue(RAY_HUE)} fillOpacity={0.45} />}
      {shown.ring_m > 0 &&
        beams.map((b, n) => (
          <circle
            key={n}
            cx={SPOTS.half + k * b.side_m}
            cy={SPOTS.half - k * b.up_m}
            r={spot}
            fill={hue(RAY_HUE)}
            fillOpacity={0.4 + 0.5 * Math.min(1, 6 * b.share)}
          />
        ))}
      <circle cx={SPOTS.half} cy={SPOTS.half} r={4} className="fill-current" />
      <text x={SPOTS.half + 7} y={SPOTS.half + 14} fontSize={10} className="fill-current">
        {t(moon ? "experiments.catseye.play.station" : "experiments.catseye.play.lamp")}
      </text>
      {!moon && (
        <g>
          <ellipse cx={SPOTS.half} cy={SPOTS.half - k * eye} rx={8} ry={4.5} fill="none" stroke="currentColor" />
          <circle cx={SPOTS.half} cy={SPOTS.half - k * eye} r={2.2} className="fill-current" />
          <text x={SPOTS.half + 12} y={SPOTS.half - k * eye + 3} fontSize={10} className="fill-current">
            {t("experiments.catseye.play.eye_mark")}
          </text>
        </g>
      )}
      <text x={8} y={SPOTS.size - 8} fontSize={10} className="fill-current">
        {`↔ ${lengthText(2 * reach, locale)}`}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units; the tilts it spans. */
const CHART = { width: 320, height: 200, left: 34, right: 306, top: 16, base: 170 };
const TILTS = Array.from({ length: 81 }, (_, i) => i);

/**
 * The trick: the share of the light that comes back, over the lamp's tilt, for
 * the three corners turned as on the page; where a prism's total reflection
 * fails in that direction its line goes on dashed, and the page's corner and
 * tilt is a dot.
 */
export function EfficiencyChart({ corner }: { corner: Corner }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (tilt: number) => CHART.left + (tilt / 80) * (CHART.right - CHART.left);
  const y = (eta: number) => CHART.base - eta * (CHART.base - CHART.top);
  const line = (kind: KindName, from: number, to: number) =>
    TILTS.filter((tilt) => tilt >= from && tilt <= to)
      .map((tilt) => `${x(tilt).toFixed(1)},${y(efficiencyOf(kind, tilt, corner.turn_deg)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.catseye.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {KIND_ORDER.map((kind, n) => {
        const limit = tirLimitDeg(kind, corner.turn_deg);
        const edge = limit === null ? 80 : Math.floor(limit);
        return (
          <g key={kind}>
            <polyline points={line(kind, 0, edge)} fill="none" stroke={hue(KIND_HUES[kind])} strokeWidth={2} />
            {limit !== null && (
              <polyline
                points={line(kind, edge, 80)}
                fill="none"
                stroke={hue(KIND_HUES[kind])}
                strokeWidth={1.2}
                strokeDasharray="4 3"
              />
            )}
            <line
              x1={CHART.right - 70}
              y1={26 + 13 * n}
              x2={CHART.right - 56}
              y2={26 + 13 * n}
              stroke={hue(KIND_HUES[kind])}
              strokeWidth={2}
            />
            <text x={CHART.right - 52} y={29 + 13 * n} fontSize={9} className="fill-current">
              {t(`experiments.catseye.play.kind_${kind}`)}
            </text>
          </g>
        );
      })}
      <circle
        cx={x(Math.min(80, corner.tilt_deg))}
        cy={y(efficiencyOf(corner.kind, Math.min(80, corner.tilt_deg), corner.turn_deg))}
        r={4.5}
        fill={hue(KIND_HUES[corner.kind])}
      />
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        1
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.catseye.chart.axis_tilt")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.catseye.chart.axis_share")}
      </text>
    </svg>
  );
}
