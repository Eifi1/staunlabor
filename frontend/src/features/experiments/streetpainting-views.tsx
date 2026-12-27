/**
 * The drawings of the painted hole: `EyeView`, the pavement as the onlooker's eye sees it, with the painting or with a
 * true pit or block; `PlanView`, the painting from above with the painter's spot its lines run to; `CutView`, a cut
 * across both, with the leaning box the painting fits from the onlooker's place.
 *
 * The page holds the state and the play, `streetpainting-sections.tsx` the text. What is painted and what a true thing
 * covers comes from the port (`simulate/streetpainting.ts`); the slabs and the shades are the drawing's own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  LENGTH_M,
  ontoFloor,
  painting,
  readCorners,
  real,
  rim,
  WIDTH_M,
  type Flat,
  type Painting,
  type Patch,
  type Solid,
} from "./simulate/streetpainting";
import { STAGE, VIEW_FRAME } from "./stage";

const PAINT_HUE = 0;
const PAINTER_HUE = 2;
const YOU_HUE = 3;

/** How strongly each face is coloured: into the pit it gets darker, the block's top is the lightest. */
const SHADES: Record<Painting["kind"], Record<string, number>> = {
  pit: { back: 0.35, left: 0.6, right: 0.5, level: 0.9 },
  block: { front: 0.55, left: 0.8, right: 0.8, level: 0.25 },
};

const pathOf = (points: readonly Flat[], close = true) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("") + (close ? "Z" : "");

/** A thing's faces, opaque over the slabs. */
function Faces({ kind, patches, place }: { kind: Painting["kind"]; patches: Patch[]; place: (at: Flat) => Flat }) {
  const hue = useChartHue();
  return (
    <g strokeLinejoin="round">
      {patches.map(({ face, corners }, i) => {
        const d = pathOf(corners.map(place));
        return (
          <g key={i}>
            <path d={d} fill="var(--bg-surface)" />
            <path
              d={d}
              fill={hue(PAINT_HUE)}
              fillOpacity={SHADES[kind][face]}
              stroke="currentColor"
              strokeOpacity={0.6}
              strokeWidth={0.6}
            />
          </g>
        );
      })}
    </g>
  );
}

const EYE = { width: 360, height: 240, cx: 180, cy: 130, across: 310, up: 180, most: 420 };
/** The slabs, a metre wide: how far to the side, and from where to where away from the painter's spot. */
const SLABS = { side: 9, from: -3, to: 24 };
/** Nearer to the eye than this, m, nothing is drawn. */
const CLOSE_M = 0.2;

/** The onlooker's eye, turned to the opening's middle: a point of the pavement to its place at 1 m, and its depth. */
function eyeOf(p: Painting) {
  const eye: Solid = [p.aside_m, -p.back_m, p.viewer_m];
  const to = [-p.aside_m, p.near_m + LENGTH_M / 2 + p.back_m, -p.viewer_m];
  const far = Math.hypot(...to);
  const [fx, fy, fz] = to.map((v) => v / far);
  const level = Math.hypot(fx, fy);
  const [rx, ry] = [fy / level, -fx / level];
  return ([x, y]: Flat) => {
    const [dx, dy, dz] = [x - eye[0], y - eye[1], -eye[2]];
    const depth = dx * fx + dy * fy + dz * fz;
    const up = dx * ry * fz - dy * rx * fz + dz * (rx * fy - ry * fx);
    return { x: (dx * rx + dy * ry) / depth, y: up / depth, depth };
  };
}

/** A slab's joint, cut off where it comes too close to the eye; none where all of it is. */
function joint(see: ReturnType<typeof eyeOf>, a: Flat, b: Flat): [Flat, Flat] | null {
  const [da, db] = [see(a).depth, see(b).depth];
  if (Math.max(da, db) <= CLOSE_M) return null;
  const at = (CLOSE_M - da) / (db - da);
  const cut: Flat = [a[0] + at * (b[0] - a[0]), a[1] + at * (b[1] - a[1])];
  return [da < CLOSE_M ? cut : a, db < CLOSE_M ? cut : b];
}

/** Every joint between the slabs. */
function joints(): [Flat, Flat][] {
  const lines: [Flat, Flat][] = [];
  for (let x = -SLABS.side; x <= SLABS.side; x++) {
    lines.push([
      [x, SLABS.from],
      [x, SLABS.to],
    ]);
  }
  for (let y = SLABS.from; y <= SLABS.to; y++) {
    lines.push([
      [-SLABS.side, y],
      [SLABS.side, y],
    ]);
  }
  return lines;
}
const JOINTS = joints();

/** What the onlooker's eye sees: the painting, or the true thing in its place; both fill the same frame. */
export function EyeView({ p, shown }: { p: Painting; shown: "painted" | "real" }) {
  const { t } = useTranslation();
  const { patches, place, slabs } = useMemo(() => {
    const see = eyeOf(p);
    const both = { painted: painting(p), real: real(p) };
    const all = [...both.painted, ...both.real].flatMap((patch) => patch.corners).concat(rim(p));
    const [xs, ys] = [all.map((at) => see(at).x), all.map((at) => see(at).y)];
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [low, high] = [Math.min(...ys), Math.max(...ys)];
    const scale = Math.min(EYE.across / (right - left), EYE.up / (high - low), EYE.most);
    const place = (at: Flat): Flat => {
      const { x, y } = see(at);
      return [EYE.cx + scale * (x - (left + right) / 2), EYE.cy - scale * (y - (low + high) / 2)];
    };
    const slabs = JOINTS.flatMap(([a, b]) => {
      const kept = joint(see, a, b);
      return kept ? [pathOf(kept.map(place), false)] : [];
    }).join("");
    return { patches: both[shown], place, slabs };
  }, [p, shown]);
  return (
    <svg
      viewBox={`0 0 ${EYE.width} ${EYE.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.streetpainting.view_eye")}
    >
      <path d={slabs} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      <Faces kind={p.kind} patches={patches} place={place} />
      {p.kind === "pit" && <path d={pathOf(rim(p).map(place))} fill="none" stroke="currentColor" strokeWidth={1.5} />}
      <text
        x={10}
        y={20}
        fontSize={12}
        fontWeight={600}
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={5}
        paintOrder="stroke"
      >
        {t(`experiments.streetpainting.drawing.${p.kind}_${shown}`)}
      </text>
    </svg>
  );
}

/** The two smaller drawings: the strip for the key on top, the drawing's field below it. */
const SMALL = { width: 360, height: 206, left: 10, right: 350, top: 34, base: 178 };

/** The painter's spot or eye, a full dot, and the onlooker's, a ring round it when they are at one place. */
function Eyes({ painter, you }: { painter: Flat; you: Flat }) {
  const hue = useChartHue();
  return (
    <g>
      <circle cx={painter[0]} cy={painter[1]} r={3.5} fill={hue(PAINTER_HUE)} />
      <circle cx={you[0]} cy={you[1]} r={6.5} fill="none" stroke={hue(YOU_HUE)} strokeWidth={2.5} />
    </g>
  );
}

/** What dot and ring are, above a small drawing, and a metre's length under it. */
function SmallFrame({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const d = (key: string) => t(`experiments.streetpainting.drawing.${key}`);
  return (
    <g fontSize={11} className="fill-current">
      <Eyes painter={[16, 14]} you={[196, 14]} />
      <text x={28} y={18}>
        {d("painter")}
      </text>
      <text x={210} y={18}>
        {d("you")}
      </text>
      <path
        d={`M${SMALL.right - scale},${SMALL.height - 12}H${SMALL.right}m0,-3v6M${SMALL.right - scale},${SMALL.height - 15}v6`}
        fill="none"
        stroke="currentColor"
      />
      <text x={SMALL.right - scale - 6} y={SMALL.height - 8} textAnchor="end">
        1 m
      </text>
    </g>
  );
}

/** The painting from above, away from the painter to the right, with the lines its upright edges lie on. */
export function PlanView({ p }: { p: Painting }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { patches, scale, place, rays } = useMemo(() => {
    const patches = painting(p);
    const level = p.kind === "pit" ? -p.size_m : p.size_m;
    // To the rim for a pit, whose edges are painted on this side of it, to the painted top for a block.
    const ends = rim(p).map(([x, y]) => ontoFloor([x, y, Math.max(0, level)], [0, 0], p.eye_m));
    const all = ends.concat(patches.flatMap((patch) => patch.corners));
    const from = Math.min(0, -p.back_m) - 0.3;
    const long = Math.max(...all.map(([, y]) => y)) + 0.2 - from;
    const half = Math.max(Math.abs(p.aside_m) + 0.3, ...all.map(([x]) => Math.abs(x) + 0.2));
    const scale = Math.min((SMALL.right - SMALL.left) / long, (SMALL.base - SMALL.top) / (2 * half));
    const x0 = (SMALL.left + SMALL.right - scale * long) / 2;
    const place = ([x, y]: Flat): Flat => [x0 + scale * (y - from), (SMALL.top + SMALL.base) / 2 + scale * x];
    return { patches, scale, place, rays: ends.map((end) => pathOf([place([0, 0]), place(end)], false)).join("") };
  }, [p]);
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.streetpainting.view_plan")}
      data-no-dock
    >
      <Faces kind={p.kind} patches={patches} place={place} />
      <path d={pathOf(rim(p).map(place))} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path d={rays} fill="none" stroke={hue(PAINTER_HUE)} strokeDasharray="4 3" />
      <Eyes painter={place([0, 0])} you={place([p.aside_m, -p.back_m])} />
      <SmallFrame scale={scale} />
    </svg>
  );
}

/** A cut across the pavement, looked at from the painter's side: the true box dashed, the one the painting fits from the
 *  onlooker's place full, and the lines of sight that both its lower (or upper) corners and the paint lie on. */
export function CutView({ p }: { p: Painting }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const half = WIDTH_M / 2;
  const level = p.kind === "pit" ? -p.size_m : p.size_m;
  const [[a, , deep], [b]] = readCorners(p);
  const painted = (half * p.eye_m) / (p.eye_m - level);
  const xs = [-half, half, -painted, painted, a, b, p.aside_m - 0.2, p.aside_m + 0.2, -0.2, 0.2];
  const [left, right] = [Math.min(...xs) - 0.1, Math.max(...xs) + 0.1];
  const [top, foot] = [Math.max(p.eye_m, p.viewer_m) + 0.15, Math.min(0, level, deep) - 0.1];
  const scale = Math.min((SMALL.right - SMALL.left) / (right - left), (SMALL.base - SMALL.top) / (top - foot));
  const place = ([x, z]: Flat): Flat => [
    (SMALL.left + SMALL.right) / 2 + scale * (x - (left + right) / 2),
    (SMALL.top + SMALL.base) / 2 - scale * (z - (top + foot) / 2),
  ];
  const you: Flat = [p.aside_m, p.viewer_m];
  // For a pit the line of sight goes on under the pavement, for a block it ends on it.
  const sight = (x: number, corner: number) => {
    const end: Flat = p.kind === "pit" ? [corner, deep] : [x, 0];
    return pathOf([place(you), place(end)], false);
  };
  const floor = place([0, 0])[1];
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.streetpainting.view_cut")}
      data-no-dock
    >
      <line x1={SMALL.left} y1={floor} x2={SMALL.right} y2={floor} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={pathOf([place([-half, 0]), place([a, deep]), place([b, deep]), place([half, 0])])}
        fill={hue(PAINT_HUE)}
        fillOpacity={0.3}
        stroke={hue(PAINT_HUE)}
        strokeWidth={2}
      />
      <path
        d={pathOf([place([-half, 0]), place([-half, level]), place([half, level]), place([half, 0])])}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <path d={sight(-painted, a) + sight(painted, b)} fill="none" stroke={hue(YOU_HUE)} />
      <Eyes painter={place([0, p.eye_m])} you={place(you)} />
      <SmallFrame scale={scale} />
    </svg>
  );
}
