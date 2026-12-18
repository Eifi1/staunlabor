/**
 * The drawings of the vortices' page: `FrontView`, the cylinders from the
 * front with the rings across the water; `GapView`, the gap cut along the
 * axis with Couette's speed across it and the rings' stream lines; `PlaneView`,
 * the plane of the two Reynolds numbers with the onset's line, Rayleigh's and
 * the cylinders' point; and `MomentumView`, the trick's angular momentum across
 * the gap.
 *
 * Apart from `couette-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `couette-sections.tsx` the text below it, and this file the drawings.
 *
 * Every number drawn is the port's (`simulate/couette.ts`): the rings' height
 * and count, their shape across the gap, the speed profile, the line. What the
 * drawing adds is its own: the cylinders' marks turning with them, and the
 * rings drawn at once and at full strength above the onset, which the linear
 * model does not say.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STEPS, speedMS, type Cylinders, type Onset } from "./simulate/couette";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 1;
const RING_HUE = 4;
const LINE_HUE = 2;
const POINT_HUE = 4;
const CURVE_HUES = [2, 4, 0] as const;

/** The front: 160 by 330 px, the water 270 px tall, the column's middle at 80. */
const FRONT = { width: 160, height: 330, top: 36, foot: 306, cx: 80, widest: 70 } as const;
/** Marks round each cylinder, and how much the rim's ellipse is squashed. */
const MARKS = 12;
const TILT = 0.18;

/** The cylinders seen from the front: the inner one's marks turn with it, the
 *  outer's on its rim; with `ringM` the rings stand across the water, each
 *  `ringM` tall, counted up from the floor. */
export function FrontView({
  cylinders,
  innerAngle,
  outerAngle,
  ringM,
}: {
  cylinders: Cylinders;
  innerAngle: number;
  outerAngle: number;
  ringM: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tall = FRONT.foot - FRONT.top;
  const px = Math.min(tall / cylinders.height_m, FRONT.widest / cylinders.outer_radius_m);
  const top = FRONT.foot - cylinders.height_m * px;
  const [r1, r2] = [cylinders.inner_radius_m * px, cylinders.outer_radius_m * px];
  const marks = (radius: number, angle: number) =>
    Array.from({ length: MARKS }, (_, i) => angle + (2 * Math.PI * i) / MARKS)
      .filter((a) => Math.cos(a) > 0)
      .map((a) => ({ x: FRONT.cx + radius * Math.sin(a), depth: Math.cos(a) }));
  const count = ringM === null ? 0 : Math.round(cylinders.height_m / ringM);
  const ring = ringM === null ? 0 : ringM * px;
  return (
    <svg
      viewBox={`0 0 ${FRONT.width} ${FRONT.height}`}
      role="img"
      aria-label={t("experiments.couette.view_front")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={FRONT.cx - r2}
        y={top}
        width={2 * r2}
        height={FRONT.foot - top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.14}
      />
      <rect
        x={FRONT.cx - r1}
        y={top - 14}
        width={2 * r1}
        height={FRONT.foot - top + 14}
        className="fill-current"
        fillOpacity={0.35}
      />
      <ellipse cx={FRONT.cx} cy={top - 14} rx={r1} ry={r1 * TILT} className="fill-current" fillOpacity={0.5} />
      {marks(r1, innerAngle).map(({ x, depth }, i) => (
        <line
          key={`i${i}`}
          x1={x}
          y1={top - 14}
          x2={x}
          y2={FRONT.foot}
          stroke="currentColor"
          strokeOpacity={0.25 + 0.5 * depth}
        />
      ))}
      {Array.from({ length: count }, (_, j) => (
        <rect
          key={j}
          x={FRONT.cx - r2}
          y={Math.max(top, FRONT.foot - (j + 1) * ring)}
          width={2 * r2}
          height={FRONT.foot - j * ring - Math.max(top, FRONT.foot - (j + 1) * ring)}
          fill={hue(RING_HUE)}
          fillOpacity={j % 2 === 0 ? 0.32 : 0.08}
        />
      ))}
      <ellipse cx={FRONT.cx} cy={top} rx={r2} ry={r2 * TILT} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <path
        d={`M${FRONT.cx - r2},${top - 20}V${FRONT.foot}A${r2},${r2 * TILT} 0 0 0 ${FRONT.cx + r2},${FRONT.foot}V${top - 20}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <ellipse cx={FRONT.cx} cy={top - 20} rx={r2} ry={r2 * TILT} fill="none" stroke="currentColor" strokeWidth={2} />
      {marks(r2, outerAngle).map(({ x, depth }, i) => (
        <line
          key={`o${i}`}
          x1={x}
          y1={top - 26}
          x2={x}
          y2={top - 14}
          stroke="currentColor"
          strokeWidth={2}
          strokeOpacity={0.3 + 0.6 * depth}
        />
      ))}
    </svg>
  );
}

/** The cut: the gap 100 px wide between its walls, Couette's speed in a strip
 *  above, one pair of rings below at their true height. */
const GAP = { width: 240, height: 300, inner: 70, outer: 170, strip: 14, stripFoot: 60, cells: 72, wall: 12 } as const;
const LEVELS = [0.12, 0.35, 0.6, 0.85] as const;

type Point = readonly [number, number];

/** Where `σ·f` crosses `c` between the grid's points `i` and `i + 1`, as a share of the gap. */
const crossing = (f: readonly number[], i: number, c: number, sigma: number) =>
  (i + (c - sigma * f[i]) / (sigma * f[i + 1] - sigma * f[i])) / STEPS;

/** The closed lines `σ·f(x)·|sin kz| = c` within one ring: for each run of the
 *  grid where `σ·f ≥ c`, its lower branch out and its upper branch back, `z`
 *  in rings (0 to 1) and `x` in gaps (0 to 1). */
function contours(f: readonly number[], c: number, sigma: number): Point[][] {
  const out: Point[][] = [];
  let i = 0;
  while (i <= STEPS) {
    if (sigma * f[i] < c) {
      i += 1;
      continue;
    }
    const start = i;
    while (i <= STEPS && sigma * f[i] >= c) i += 1;
    const end = i - 1;
    const left = start > 0 ? crossing(f, start - 1, c, sigma) : 0;
    const right = end < STEPS ? crossing(f, end, c, sigma) : 1;
    const low: Point[] = [];
    for (let j = start; j <= end; j++) low.push([j / STEPS, Math.asin(c / (sigma * f[j])) / Math.PI]);
    out.push([[left, 0.5], ...low, [right, 0.5], ...low.map(([x, z]): Point => [x, 1 - z]).reverse()]);
  }
  return out;
}

/** The gap cut along the axis: the inner wall left, the glass right; above,
 *  Couette's speed `v(r)` across the gap; below, one pair of rings, their
 *  stream lines from `shape` (the port's `x·u`), an arrow on each ring's
 *  outermost line the way the water turns; faint and dashed below the onset,
 *  where the rings would stand; the radius where the water stands still,
 *  turned against, dashed through both. */
export function GapView({
  cylinders,
  innerRpm,
  outerRpm,
  shape,
  onset,
  rings,
  nodalM,
}: {
  cylinders: Cylinders;
  innerRpm: number;
  outerRpm: number;
  shape: readonly number[];
  onset: Onset;
  rings: boolean;
  nodalM: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { inner_radius_m: r1, outer_radius_m: r2 } = cylinders;
  const across = GAP.outer - GAP.inner;
  const xOf = (share: number) => GAP.inner + share * across;
  const ringPx = (across * Math.PI) / onset.wavenumber;
  const speeds = Array.from({ length: 25 }, (_, i) =>
    speedMS(cylinders, innerRpm, outerRpm, r1 + ((r2 - r1) * i) / 24),
  );
  const most = Math.max(...speeds.map(Math.abs)) || 1;
  const mid = (GAP.strip + GAP.stripFoot) / 2;
  const half = (GAP.stripFoot - GAP.strip) / 2;
  const curve = speeds.map((v, i) => `${xOf(i / 24).toFixed(1)},${(mid - (half * v) / most).toFixed(1)}`).join(" ");
  const nodalX = nodalM === null ? null : xOf((nodalM - r1) / (r2 - r1));
  const style = rings ? { opacity: 0.9 } : { opacity: 0.45, dash: "3 3" };
  return (
    <svg
      viewBox={`0 0 ${GAP.width} ${GAP.height}`}
      role="img"
      aria-label={t("experiments.couette.view_gap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={GAP.inner} y1={mid} x2={GAP.outer} y2={mid} stroke="currentColor" strokeOpacity={0.4} />
      <polyline points={curve} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2} />
      <text x={GAP.outer + 4} y={mid + 3} fontSize={9} className="fill-current">
        v(r)
      </text>
      <rect
        x={GAP.inner - GAP.wall}
        y={GAP.strip}
        width={GAP.wall}
        height={GAP.height - GAP.strip - 8}
        className="fill-current"
        fillOpacity={0.4}
      />
      <rect
        x={GAP.outer}
        y={GAP.strip}
        width={GAP.wall}
        height={GAP.height - GAP.strip - 8}
        fill={hue(WATER_HUE)}
        fillOpacity={0.25}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {nodalX !== null && (
        <line x1={nodalX} y1={GAP.strip} x2={nodalX} y2={GAP.height - 8} stroke="currentColor" strokeDasharray="2 3" />
      )}
      {[0, 1].map((cell) =>
        [1, -1].map((sigma) =>
          LEVELS.flatMap((c, level) =>
            contours(shape, c, sigma).map((points, n) => {
              const foot = GAP.cells + (2 - cell) * ringPx;
              const d = points.map(([x, z]) => `${xOf(x).toFixed(1)},${(foot - z * ringPx).toFixed(1)}`).join("L");
              const turn = sigma * (cell === 0 ? -1 : 1);
              const [tx, tz] = points[Math.floor(points.length * 0.75)];
              return (
                <g key={`${cell}${sigma}${level}${n}`}>
                  <path
                    d={`M${d}Z`}
                    fill="none"
                    stroke={hue(RING_HUE)}
                    strokeWidth={1.4}
                    strokeOpacity={style.opacity}
                    strokeDasharray={style.dash}
                  />
                  {level === 0 && (
                    <path
                      d={`M${xOf(tx) + 5 * turn},${foot - tz * ringPx}l${-7 * turn},-4v8Z`}
                      fill={hue(RING_HUE)}
                      fillOpacity={style.opacity}
                    />
                  )}
                </g>
              );
            }),
          ),
        ),
      )}
      <line
        x1={GAP.inner}
        y1={GAP.cells + ringPx}
        x2={GAP.outer}
        y2={GAP.cells + ringPx}
        stroke="currentColor"
        strokeOpacity={0.2}
      />
    </svg>
  );
}

/** The plane: 320 by 200 px, its frame's corners. */
const PLANE = { width: 320, height: 200, left: 34, right: 310, top: 12, base: 172 } as const;

/** The plane of the two Reynolds numbers, `Re₂` from `−x` to `x` across and
 *  `Re₁` from naught to `y` up: the rings above the onset's `line` (shaded),
 *  Rayleigh's line `Re₁ = Re₂/η` dashed, the onset with the outer still
 *  marked with its number, and the cylinders' point. */
export function PlaneView({
  eta,
  span,
  line,
  point,
  rings,
}: {
  eta: number;
  span: { x: number; y: number };
  line: readonly { re_outer: number; re_inner: number }[];
  point: { re_outer: number; re_inner: number };
  rings: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const px = (re2: number) => PLANE.left + ((re2 + span.x) / (2 * span.x)) * (PLANE.right - PLANE.left);
  const py = (re1: number) => PLANE.base - (re1 / span.y) * (PLANE.base - PLANE.top);
  const clampX = (v: number) => Math.min(PLANE.right, Math.max(PLANE.left, v));
  const clampY = (v: number) => Math.min(PLANE.base, Math.max(PLANE.top, v));
  const curve = line.map((p) => `${px(p.re_outer).toFixed(1)},${py(p.re_inner).toFixed(1)}`);
  const still = line.reduce((best, p) => (Math.abs(p.re_outer) < Math.abs(best.re_outer) ? p : best), line[0]);
  const rayleighTop = Math.min(span.y, span.x / eta);
  return (
    <svg
      viewBox={`0 0 ${PLANE.width} ${PLANE.height}`}
      role="img"
      aria-label={t("experiments.couette.view_plane")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="couette-plane">
          <rect x={PLANE.left} y={PLANE.top} width={PLANE.right - PLANE.left} height={PLANE.base - PLANE.top} />
        </clipPath>
      </defs>
      <g clipPath="url(#couette-plane)">
        <polygon
          points={`${PLANE.left},${PLANE.top - 400} ${curve.join(" ")} ${PLANE.right},${PLANE.top - 400}`}
          fill={hue(RING_HUE)}
          fillOpacity={0.14}
        />
        <polyline points={curve.join(" ")} fill="none" stroke={hue(RING_HUE)} strokeWidth={2} />
        <line
          x1={px(0)}
          y1={py(0)}
          x2={px(rayleighTop * eta)}
          y2={py(rayleighTop)}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      </g>
      <line x1={PLANE.left} y1={PLANE.base} x2={PLANE.right} y2={PLANE.base} stroke="currentColor" />
      <line x1={px(0)} y1={PLANE.top} x2={px(0)} y2={PLANE.base} stroke="currentColor" strokeOpacity={0.4} />
      <circle cx={px(0)} cy={py(still.re_inner)} r={3} fill="none" stroke="currentColor" />
      <text x={px(0) - 6} y={py(still.re_inner) + 14} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(still.re_inner, 1, locale)}
      </text>
      <text
        x={px(0.5 * rayleighTop * eta) + 8}
        y={py(0.5 * rayleighTop) + 3}
        fontSize={9}
        textAnchor="start"
        className="fill-current"
      >
        {t("experiments.couette.plane.rayleigh")}
      </text>
      <text x={PLANE.left + 3} y={PLANE.top + 10} fontSize={9} className="fill-current">
        {t("experiments.couette.plane.rings")}
      </text>
      <text x={PLANE.right} y={PLANE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.couette.plane.axis_outer")}
      </text>
      <text x={PLANE.left} y={PLANE.height - 6} fontSize={9} className="fill-current">
        {t("experiments.couette.plane.axis_inner")}
      </text>
      <circle
        cx={clampX(px(point.re_outer))}
        cy={clampY(py(point.re_inner))}
        r={5}
        fill={rings ? hue(POINT_HUE) : "none"}
        stroke={hue(POINT_HUE)}
        strokeWidth={2}
      />
    </svg>
  );
}

/** The trick's chart: 320 by 170 px. */
const TRICK = { width: 320, height: 170, left: 30, right: 250, top: 14, base: 140, most: 1.7 } as const;

/** The water's angular momentum per mass, `r·v`, across the gap over the inner
 *  wall's, for three outer speeds as shares of the inner's: still, on
 *  Rayleigh's line (`η²`), as fast. */
export function MomentumView({ cylinders, shares }: { cylinders: Cylinders; shares: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { inner_radius_m: r1, outer_radius_m: r2 } = cylinders;
  const at = (share: number) => (r1 + (r2 - r1) * share) as number;
  const wall = r1 * speedMS(cylinders, 1, 0, r1);
  const y = (l: number) => TRICK.base - (l / TRICK.most) * (TRICK.base - TRICK.top);
  const x = (share: number) => TRICK.left + share * (TRICK.right - TRICK.left);
  const names = ["still", "line", "along"] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.couette.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line
        x1={TRICK.left}
        y1={y(1)}
        x2={TRICK.right}
        y2={y(1)}
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeDasharray="3 3"
      />
      {shares.map((share, k) => {
        const points = Array.from({ length: 21 }, (_, i) => {
          const r = at(i / 20);
          return `${x(i / 20).toFixed(1)},${y((r * speedMS(cylinders, 1, share, r)) / wall).toFixed(1)}`;
        });
        const end = (r2 * speedMS(cylinders, 1, share, r2)) / wall;
        return (
          <g key={share}>
            <polyline points={points.join(" ")} fill="none" stroke={hue(CURVE_HUES[k])} strokeWidth={2.2} />
            <text x={TRICK.right + 4} y={y(end) + 3} fontSize={9} fill={hue(CURVE_HUES[k])}>
              {t(`experiments.couette.trick.${names[k]}`)}
            </text>
          </g>
        );
      })}
      <text x={TRICK.left + 2} y={TRICK.top - 3} fontSize={9} className="fill-current">
        {t("experiments.couette.trick.axis_l")}
      </text>
      <text x={TRICK.right} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.couette.trick.axis_r")}
      </text>
    </svg>
  );
}
