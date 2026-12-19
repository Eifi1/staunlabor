/**
 * The drawings of the two-shapes page: `SeenView` (the wire as the reader's eye
 * sees it, with the two outlines it is meant to be), `PlanView` (the wire, the
 * two eye points and the reader from above) and `CutView` (the trick: a plane
 * through the axis, where two lines of sight cross).
 *
 * Apart from `cylinder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cylinder-sections.tsx`
 * the text below it, and this file the drawings. Every place drawn is the
 * port's (`simulate/cylinder.ts`): the wire's points, the picture, the eye
 * points, the outlines. What is only the drawing's own is its scale.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  STEPS,
  azimuth,
  corners,
  eye,
  image,
  outlineM,
  picture,
  point,
  wire as wireOf,
  type Shape,
  type Vec2,
  type Vec3,
  type Wire,
} from "./simulate/cylinder";
import { STAGE, VIEW_FRAME } from "./stage";

const FRONT_HUE = 1;
const BACK_HUE = 2;
const EYE_HUE = 3;
/** The square views, and the cut's frame. */
const SQUARE = 300;
const CUT = { width: 360, height: 220, pad: 28 } as const;
/** A label's halo in the frame's colour, so it reads over the lines under it. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;
const fixed = (x: number) => x.toFixed(1);
const pathOf = (points: Vec2[], closed = true) =>
  `M${points.map(([x, y]) => `${fixed(x)},${fixed(y)}`).join("L")}${closed ? "Z" : ""}`;

/** An outline's points, in the middle plane: its corners, or the circle's 720. */
function outlinePoints(shape: Shape, widthM: number): Vec2[] {
  const found = corners(shape, widthM);
  if (found.length > 0) return found.map(([a, r]) => [r * Math.cos(a), r * Math.sin(a)]);
  return Array.from({ length: STEPS }, (_, k) => {
    const phi = azimuth(k);
    const r = outlineM(shape, widthM, phi);
    return [r * Math.cos(phi), r * Math.sin(phi)];
  });
}

/** Where an eye sees a point, or null where the point is at the eye or behind it. */
function seenAt(from: Vec3, p: Vec3): Vec2 | null {
  const ahead = (p[0] - from[0]) * -from[0] + (p[1] - from[1]) * -from[1] + (p[2] - from[2]) * -from[2];
  return ahead > 1e-6 ? image(from, p) : null;
}

/** How far from its middle the seen picture reaches, from eight sides round, level: the seen view's half width. */
export function seenHalf(w: Wire): number {
  let most = Math.max(...outlinePoints(w.front, w.front_m).map((b) => Math.hypot(b[0], b[1])));
  most = Math.max(most, w.back_m / 2);
  for (let k = 0; k < 8; k++) {
    for (const b of picture(w, k * 45, 0)) most = Math.max(most, Math.abs(b[0]), Math.abs(b[1]));
  }
  return 1.15 * most;
}

/** The wire as the reader's eye sees it from `around` and `up`: the wire, the
 *  front outline (dashed, its colour) and the back one (dashed, its colour) as
 *  they would be seen, and the eye points where they are in sight. */
export function SeenView({ wire, around, up, half }: { wire: Wire; around: number; up: number; half: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = SQUARE / 2 / half;
  const at = (b: Vec2): Vec2 => [SQUARE / 2 + k * b[0], SQUARE / 2 - k * b[1]];
  const from = eye(wire, around, up);
  const eyes: [string, number, Vec2 | null][] = [
    [t("experiments.cylinder.seen.front"), FRONT_HUE, seenAt(from, [0, 0, -wire.eye_m])],
    [t("experiments.cylinder.seen.back"), BACK_HUE, seenAt(from, [0, 0, wire.eye_m])],
  ];
  const [first, second] = eyes.map(([, , b]) => b);
  return (
    <svg
      viewBox={`0 0 ${SQUARE} ${SQUARE}`}
      role="img"
      aria-label={t("experiments.cylinder.view_seen")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      {first && second && (
        <line
          x1={at(first)[0]}
          y1={at(first)[1]}
          x2={at(second)[0]}
          y2={at(second)[1]}
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="2 4"
        />
      )}
      <path
        d={pathOf(outlinePoints(wire.front, wire.front_m).map(at))}
        fill="none"
        stroke={hue(FRONT_HUE)}
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <path
        d={pathOf(outlinePoints(wire.back, wire.back_m).map(at))}
        fill="none"
        stroke={hue(BACK_HUE)}
        strokeWidth={1.4}
        strokeDasharray="2 3"
      />
      <path
        d={pathOf(picture(wire, around, up).map(at))}
        fill="none"
        className="stroke-current text-primary"
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      {eyes.map(([label, h, b]) =>
        b === null ? null : (
          <g key={label}>
            <circle cx={at(b)[0]} cy={at(b)[1]} r={4} fill={hue(h)} />
            <text x={at(b)[0] + 6} y={at(b)[1] - 6} fontSize={11} className="fill-current" {...HALO}>
              {label}
            </text>
          </g>
        ),
      )}
    </svg>
  );
}

/** From above: the axis with the two eye points, the lines of sight from each
 *  past its outline's edges, the walk round them, the wire, and the reader
 *  with the line of sight to the middle. The axis runs left (front) to right. */
export function PlanView({ wire, around, up }: { wire: Wire; around: number; up: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const d = wire.eye_m;
  const k = SQUARE / 2 / (1.2 * d);
  // Seen from above: along the axis to the right, the front eye's right upwards.
  const at = (p: Vec3): Vec2 => [SQUARE / 2 + k * p[2], SQUARE / 2 - k * p[0]];
  const reader = eye(wire, around, up);
  const front = at([0, 0, -d]);
  const back = at([0, 0, d]);
  /** A line of sight from an eye through an outline's edge in the middle plane, on to the other eye's plane. */
  const sight = (from: number, edge: number): [Vec2, Vec2] => [at([0, 0, from]), at([2 * edge, 0, -from])];
  const edges: [number, number, number][] = [
    [-d, wire.front_m / 2, FRONT_HUE],
    [-d, -wire.front_m / 2, FRONT_HUE],
    [d, wire.back_m / 2, BACK_HUE],
    [d, -wire.back_m / 2, BACK_HUE],
  ];
  const label = (text: string, p: Vec2, dy: number) => (
    <text x={p[0]} y={p[1] + dy} fontSize={11} textAnchor="middle" className="fill-current" {...HALO}>
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SQUARE} ${SQUARE}`}
      role="img"
      aria-label={t("experiments.cylinder.view_plan")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <circle
        cx={SQUARE / 2}
        cy={SQUARE / 2}
        r={k * d}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="3 4"
      />
      <line x1={front[0]} y1={front[1]} x2={back[0]} y2={back[1]} stroke="currentColor" strokeOpacity={0.4} />
      {edges.map(([from, edge, h], i) => {
        const [a, b] = sight(from, edge);
        return (
          <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={hue(h)} strokeOpacity={0.7} strokeWidth={1} />
        );
      })}
      <path d={pathOf(wireOf(wire).map(at))} fill="none" className="stroke-current text-primary" strokeWidth={2} />
      <line
        x1={at(reader)[0]}
        y1={at(reader)[1]}
        x2={SQUARE / 2}
        y2={SQUARE / 2}
        stroke={hue(EYE_HUE)}
        strokeDasharray="4 3"
      />
      <circle cx={front[0]} cy={front[1]} r={4.5} fill={hue(FRONT_HUE)} />
      <circle cx={back[0]} cy={back[1]} r={4.5} fill={hue(BACK_HUE)} />
      <circle cx={at(reader)[0]} cy={at(reader)[1]} r={6} fill="none" stroke={hue(EYE_HUE)} strokeWidth={2} />
      {label(t("experiments.cylinder.seen.front"), front, 18)}
      {label(t("experiments.cylinder.seen.back"), back, 18)}
      {/* Above the reader, the eye points' names below theirs: at an eye point the two do not cover each other. */}
      {label(t("experiments.cylinder.seen.you"), at(reader), -12)}
    </svg>
  );
}

/** The trick: the plane through the axis at the wire's point nearest the
 *  front eye (above) and opposite it (below). In each half the front eye's
 *  line through its outline and the back eye's through its own cross at the
 *  wire. Across the axis drawn larger than along it. */
export function CutView({ wire, phi }: { wire: Wire; phi: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const d = wire.eye_m;
  const halves = [phi, phi + Math.PI].map((a, i) => ({
    sign: i === 0 ? 1 : -1,
    front: outlineM(wire.front, wire.front_m, a),
    back: outlineM(wire.back, wire.back_m, a),
    p: point(wire, a),
  }));
  const reach = 1.25 * Math.max(...halves.flatMap((h) => [h.front, h.back, Math.hypot(h.p[0], h.p[1])]));
  const x = (z: number) => CUT.pad + ((z + d) / (2 * d)) * (CUT.width - 2 * CUT.pad);
  const y = (r: number) => CUT.height / 2 - (r / reach) * (CUT.height / 2 - 12);
  const line = (z1: number, r1: number, z2: number, r2: number, h: number, key: string) => (
    <line key={key} x1={x(z1)} y1={y(r1)} x2={x(z2)} y2={y(r2)} stroke={hue(h)} strokeWidth={1.3} />
  );
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.cylinder.view_cut")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={x(-d)} y1={y(0)} x2={x(d)} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
      <line
        x1={x(0)}
        y1={8}
        x2={x(0)}
        y2={CUT.height - 8}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeDasharray="3 3"
      />
      {halves.map((h) => {
        const r = h.sign * Math.hypot(h.p[0], h.p[1]);
        // Each line of sight runs from its eye through its outline's point on to the other eye's side.
        return (
          <g key={h.sign}>
            {line(-d, 0, d, 2 * h.sign * h.front, FRONT_HUE, "front")}
            {line(d, 0, -d, 2 * h.sign * h.back, BACK_HUE, "back")}
            <circle cx={x(0)} cy={y(h.sign * h.front)} r={3.5} fill={hue(FRONT_HUE)} />
            <circle cx={x(0)} cy={y(h.sign * h.back)} r={3.5} fill={hue(BACK_HUE)} />
            <circle cx={x(h.p[2])} cy={y(r)} r={5} className="fill-current text-primary" />
          </g>
        );
      })}
      <circle cx={x(-d)} cy={y(0)} r={4.5} fill={hue(FRONT_HUE)} />
      <circle cx={x(d)} cy={y(0)} r={4.5} fill={hue(BACK_HUE)} />
      <text x={x(-d)} y={y(0) - 10} fontSize={11} textAnchor="start" className="fill-current" {...HALO}>
        {t("experiments.cylinder.seen.front")}
      </text>
      <text x={x(d)} y={y(0) - 10} fontSize={11} textAnchor="end" className="fill-current" {...HALO}>
        {t("experiments.cylinder.seen.back")}
      </text>
      <text x={x(0) + 4} y={14} fontSize={10} className="fill-current" {...HALO}>
        {t("experiments.cylinder.seen.middle")}
      </text>
    </svg>
  );
}
