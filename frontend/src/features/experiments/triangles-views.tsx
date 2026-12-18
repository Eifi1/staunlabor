/**
 * The drawings of the triangles' page: `SceneView`, `WallView`, `MapView`.
 *
 * Apart from `triangles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `triangles-sections.tsx`
 * the text below it, and this file the drawings. Every place drawn is the
 * port's (`simulate/triangles.ts`): the wall's triangle, the light to its
 * corners, the plane's cut, the held triangle as laid in, its shadow, the map.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { SIDE_M, targets, type Shape, type TrianglesFigures, type Vec2, type Vec3 } from "./simulate/triangles";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 3;
const CARD_HUE = 1;
const GOAL_HUE = 2;
/** The wall drawn: 1.4 m across, from 0.6 m below the lamp's height to 0.7 m above. */
const WALL = { half: 0.7, low: -0.6, high: 0.7 };
/** The view from the side and above: its size, and how the wall's width recedes (oblique, 35°, at 0.7, so a
 *  plane tilted about the wall's horizontal is not seen edge-on). */
const SCENE = {
  width: 360,
  height: 220,
  depthX: 0.7 * Math.cos((35 * Math.PI) / 180),
  depthY: 0.7 * Math.sin((35 * Math.PI) / 180),
};
/** The wall from the front: 1.3 m square round the middle of its triangle, a pixel a 5 mm. */
const FRONT = { size: 260, half: 0.65, mid: 0.05 };
const LETTERS = ["A", "B", "C"];
/** A label's halo in the frame's colour, so it reads over the lines and dots under it. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;
const fixed = (x: number) => x.toFixed(1);

/** Points to an SVG path's corners. */
const pathOf = (points: [number, number][]) => `M${points.map(([x, y]) => `${fixed(x)},${fixed(y)}`).join("L")}Z`;

/** The view's scale and origin for a lamp `H` from the wall: the lamp, the wall and its width all in. */
function sceneFrame(lampM: number) {
  const k = Math.min((SCENE.width - 24) / (lampM + 1.1), (SCENE.height - 24) / 1.862);
  const x0 = SCENE.width / 2 - (k * (lampM - 0.2)) / 2;
  const y0 = SCENE.height / 2 + k * 0.05;
  return (p: Vec3): [number, number] => [x0 + k * (p[2] + SCENE.depthX * p[0]), y0 - k * (p[1] + SCENE.depthY * p[0])];
}

/** The lamp, the wall with its triangle and the shadow, the light to the
 *  triangle's corners (the pyramid the held triangle must lie in), where the
 *  plane cuts that light (dashed) and the held triangle in its plane, its
 *  corners' light on to the wall (dotted), from the side and above. */
export function SceneView({
  lampM,
  figures,
  cutPoints,
}: {
  lampM: number;
  figures: TrianglesFigures;
  cutPoints: Vec3[] | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const at = sceneFrame(lampM);
  const goal = targets(lampM);
  const wall = [
    at([-WALL.half, WALL.low, lampM]),
    at([WALL.half, WALL.low, lampM]),
    at([WALL.half, WALL.high, lampM]),
    at([-WALL.half, WALL.high, lampM]),
  ];
  const lamp = at([0, 0, 0]);
  const shadows = figures.shadows_m;
  const whole = shadows.every((w) => w !== null);
  const corners = figures.corners_m.map(at);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.triangles.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <path d={pathOf(wall)} />
        </clipPath>
      </defs>
      <path d={pathOf(wall)} fill={hue(LIGHT_HUE)} fillOpacity={0.16} stroke="currentColor" strokeWidth={1.2} />
      <g clipPath={`url(#${clip})`}>
        {whole && (
          <path
            d={pathOf(shadows.map((w) => at([w![0], w![1], lampM])))}
            className="fill-surface"
            fillOpacity={0.9}
            stroke="currentColor"
            strokeWidth={0.8}
          />
        )}
        <path d={pathOf(goal.map(at))} fill="none" stroke={hue(GOAL_HUE)} strokeWidth={2} />
      </g>
      {goal.map((g, i) => (
        <line key={i} x1={lamp[0]} y1={lamp[1]} x2={at(g)[0]} y2={at(g)[1]} stroke={hue(LIGHT_HUE)} strokeWidth={1} />
      ))}
      {corners.map((corner, i) => {
        const w = shadows[i];
        if (w === null || figures.behind_lamp) return null;
        const end = at([w[0], w[1], lampM]);
        return (
          <line
            key={i}
            x1={corner[0]}
            y1={corner[1]}
            x2={end[0]}
            y2={end[1]}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="1 3"
          />
        );
      })}
      <path
        d={pathOf(corners)}
        fill={hue(CARD_HUE)}
        fillOpacity={0.85}
        stroke={hue(CARD_HUE)}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {cutPoints && (
        <path
          d={pathOf(cutPoints.map(at))}
          fill="none"
          stroke={hue(LIGHT_HUE)}
          strokeWidth={1.4}
          strokeDasharray="4 3"
        />
      )}
      {corners.map(([x, y], i) => (
        <text key={i} x={x + 4} y={y - 4} fontSize={10} className="fill-current" {...HALO}>
          {LETTERS[i]}
        </text>
      ))}
      <circle cx={lamp[0]} cy={lamp[1]} r={9} fill={hue(LIGHT_HUE)} fillOpacity={0.35} />
      <circle cx={lamp[0]} cy={lamp[1]} r={4} fill={hue(LIGHT_HUE)} />
      <text x={lamp[0]} y={lamp[1] + 22} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.triangles.scene.lamp")}
      </text>
      <text x={wall[3][0]} y={wall[3][1] - 6} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.triangles.scene.wall")}
      </text>
    </svg>
  );
}

const fx = (x: number) => FRONT.size / 2 + (x / FRONT.half) * (FRONT.size / 2);
const fy = (y: number) => FRONT.size / 2 - ((y - FRONT.mid) / FRONT.half) * (FRONT.size / 2);

/** The wall's pattern: the lines of the tiling the wall's triangle is one tile of. */
function patternLines(): [number, number, number, number][] {
  const r = SIDE_M / Math.sqrt(3);
  const h = (SIDE_M * Math.sqrt(3)) / 2;
  const s3 = Math.sqrt(3) / 2;
  // Each family: its direction, its normal and where one of its lines passes.
  const families: [Vec2, Vec2, Vec2][] = [
    [
      [1, 0],
      [0, 1],
      [-SIDE_M / 2, -r / 2],
    ],
    [
      [0.5, s3],
      [s3, -0.5],
      [-SIDE_M / 2, -r / 2],
    ],
    [
      [-0.5, s3],
      [s3, 0.5],
      [SIDE_M / 2, -r / 2],
    ],
  ];
  const out: [number, number, number, number][] = [];
  for (const [d, n, p] of families) {
    const base = n[0] * p[0] + n[1] * p[1];
    for (let k = -5; k <= 5; k++) {
      const off = base + k * h;
      const [cx, cy] = [n[0] * off, n[1] * off];
      out.push([cx - 2 * d[0], cy - 2 * d[1], cx + 2 * d[0], cy + 2 * d[1]]);
    }
  }
  return out;
}
const PATTERN = patternLines();

/** The wall from the front, lit: its pattern of triangles, the one in front of
 *  the lamp outlined, the held triangle's shadow with its corners named, and
 *  from each the way (dashed) to the corner of the wall's triangle it should cover. */
export function WallView({ lampM, figures }: { lampM: number; figures: TrianglesFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const goal = targets(lampM);
  const shadows = figures.shadows_m;
  const whole = shadows.every((w) => w !== null);
  return (
    <svg
      viewBox={`0 0 ${FRONT.size} ${FRONT.size}`}
      role="img"
      aria-label={t("experiments.triangles.view_wall")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={0} y={0} width={FRONT.size} height={FRONT.size} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={FRONT.size} height={FRONT.size} fill={hue(LIGHT_HUE)} fillOpacity={0.16} />
      <g clipPath={`url(#${clip})`}>
        {whole && (
          <path
            d={pathOf(shadows.map((w) => [fx(w![0]), fy(w![1])]))}
            className="fill-surface"
            fillOpacity={0.9}
            stroke="currentColor"
            strokeWidth={1}
          />
        )}
        <g stroke="currentColor" strokeOpacity={0.3} strokeWidth={0.8}>
          {PATTERN.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={fx(x1)} y1={fy(y1)} x2={fx(x2)} y2={fy(y2)} />
          ))}
        </g>
        <path d={pathOf(goal.map((g) => [fx(g[0]), fy(g[1])]))} fill="none" stroke={hue(GOAL_HUE)} strokeWidth={2.2} />
        {whole &&
          shadows.map((w, i) => {
            const g = goal[figures.order[i]];
            return (
              <g key={i}>
                <line
                  x1={fx(w![0])}
                  y1={fy(w![1])}
                  x2={fx(g[0])}
                  y2={fy(g[1])}
                  stroke={hue(CARD_HUE)}
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
                <circle cx={fx(w![0])} cy={fy(w![1])} r={3} fill={hue(CARD_HUE)} />
                <text x={fx(w![0]) + 5} y={fy(w![1]) - 5} fontSize={11} className="fill-current" {...HALO}>
                  {LETTERS[i]}
                </text>
              </g>
            );
          })}
      </g>
    </svg>
  );
}

/** The trick's map, in its own units: a triangle of shapes, the corner where A's angle is 180° on top. */
const MAP = { width: 300, height: 262, top: [150, 16] as Vec2, left: [16, 248] as Vec2, right: [284, 248] as Vec2 };

/** A shape's place on the map: its angles as weights of the map's corners. */
function mapAt(a: number, b: number, c: number): Vec2 {
  const w = (k: 0 | 1) => (a * MAP.top[k] + b * MAP.left[k] + c * MAP.right[k]) / 180;
  return [w(0), w(1)];
}

/** A held triangle on the map: its angles and its name. */
export interface Marked {
  angles: [number, number, number];
  label: string;
  current: boolean;
}

/** The trick: every shape on the map whose angles are whole multiples of 5°,
 *  filled where the light from this lamp can be cut in it, hollow where not;
 *  the lines where one angle is the light's spread θ (dashed) and 90° (dotted);
 *  the four cardboard triangles marked, the one held filled. */
export function MapView({ shapes, spreadDeg, marked }: { shapes: Shape[]; spreadDeg: number; marked: Marked[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lineAt = (angle: number, key: string, dash: string) =>
    [0, 1, 2].map((k) => {
      const one = (x: number, y: number, z: number): Vec2 =>
        k === 0 ? mapAt(x, y, z) : k === 1 ? mapAt(z, x, y) : mapAt(y, z, x);
      const [p, q] = [one(angle, 180 - angle, 0), one(angle, 0, 180 - angle)];
      return (
        <line
          key={`${key}${k}`}
          x1={p[0]}
          y1={p[1]}
          x2={q[0]}
          y2={q[1]}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray={dash}
        />
      );
    });
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.triangles.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={pathOf([MAP.top, MAP.left, MAP.right])} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      {lineAt(90, "r", "1 3")}
      {lineAt(spreadDeg, "s", "5 3")}
      {shapes.map(({ angles: [a, b, c], count }) => {
        const [x, y] = mapAt(a, b, c);
        return count > 0 ? (
          <circle key={`${a},${b}`} cx={x} cy={y} r={2.4} fill={hue(LIGHT_HUE)} />
        ) : (
          <circle key={`${a},${b}`} cx={x} cy={y} r={1.8} fill="none" stroke="currentColor" strokeOpacity={0.7} />
        );
      })}
      {marked.map(({ angles: [a, b, c], label, current }) => {
        const [x, y] = mapAt(a, b, c);
        return (
          <g key={label}>
            <circle
              cx={x}
              cy={y}
              r={5.5}
              fill={current ? hue(CARD_HUE) : "none"}
              stroke={hue(CARD_HUE)}
              strokeWidth={1.8}
            />
            <text x={x + 8} y={y + 3} fontSize={9} className="fill-current" {...HALO}>
              {label}
            </text>
          </g>
        );
      })}
      {(
        [
          ["A", MAP.top, 0, -4, "middle"],
          ["B", MAP.left, -2, 12, "start"],
          ["C", MAP.right, 2, 12, "end"],
        ] as const
      ).map(([name, [x, y], dx, dy, anchor]) => (
        <text key={name} x={x + dx} y={y + dy} fontSize={10} textAnchor={anchor} className="fill-current">
          {t("experiments.triangles.map.corner", { corner: name })}
        </text>
      ))}
    </svg>
  );
}
