/**
 * The drawings of the page of two squares that fill a third: `WheelView`, `ShareChart` and `ShearView`.
 *
 * Apart from `pythagoras-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pythagoras-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/pythagoras.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLE_DEG,
  below,
  boxes,
  figures,
  sheared,
  waterLevel,
  type Point,
  type Polygon,
  type Setup,
  type Water,
} from "./simulate/pythagoras";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const A_HUE = 1;
const B_HUE = 2;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The wheel in its own units: the axle, the board's radius and how far the boxes reach. */
const WHEEL = { width: 360, height: 316, x: 180, y: 158, board: 153, reach: 146 } as const;

const middleOf = (points: Polygon): Point => {
  const sum = points.reduce<Point>(([x, y], [px, py]) => [x + px, y + py], [0, 0]);
  return [sum[0] / points.length, sum[1] / points.length];
};
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];

/** Where water that enters a box at one of its corners runs until it meets the level: straight down, or along the wall under the corner. */
function streamIn(box: Polygon, corner: number, level: number): [Point, Point] | null {
  const from = box[corner];
  const way = (to: Point): Point => {
    const [x, y] = [to[0] - from[0], to[1] - from[1]];
    return [x / Math.hypot(x, y), y / Math.hypot(x, y)];
  };
  const [next, last] = [way(box[(corner + 1) % box.length]), way(box[(corner + box.length - 1) % box.length])];
  const down: Point = [0, -1];
  const inside = cross(next, down) <= 0 && cross(down, last) <= 0;
  const along = inside ? down : next[1] < last[1] ? next : last;
  if (along[1] >= -1e-6 || level >= from[1]) return null;
  const far = (level - from[1]) / along[1];
  return [from, [from[0] + far * along[0], level]];
}

/** The right angle's little square at the triangle's corner, or an arc for any other angle. */
function cornerMark(top: Point, a: Point, b: Point, right: boolean): Point[] {
  const size = 5;
  const way = ([x, y]: Point): Point => {
    const long = Math.hypot(x, y);
    return [(size * x) / long, (size * y) / long];
  };
  const [toA, toB] = [way([a[0] - top[0], a[1] - top[1]]), way([b[0] - top[0], b[1] - top[1]])];
  const at = ([x, y]: Point): Point => [top[0] + x, top[1] + y];
  if (right) return [at(toA), at([toA[0] + toB[0], toA[1] + toB[1]]), at(toB)];
  return Array.from({ length: 9 }, (_, i) => {
    const share = i / 8;
    return at(way([toA[0] * (1 - share) + toB[0] * share, toA[1] * (1 - share) + toB[1] * share]));
  });
}

/** The wheel seen from the front: the triangle, the flat box on each of its sides, the water in them and on its way. */
export function WheelView({ setup, turn, water }: { setup: Setup; turn: number; water: Water }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const placed = boxes(setup, turn);
  const [onA, onB, onC] = placed;
  const litres = [water.a_l, water.b_l, water.c_l];
  const levels = placed.map((box, i) => waterLevel(box, litres[i]));
  // Drawn as large as the wheel lets it: no corner passes the board's edge, however it is turned.
  const scale = WHEEL.reach / Math.max(...placed.flat().map(([x, y]) => Math.hypot(x, y)));
  const at = ([x, y]: Point): Point => [WHEEL.x + scale * x, WHEEL.y - scale * y];
  const points = (polygon: Polygon) =>
    polygon
      .map(at)
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" ");
  // The passages: the box on a meets the one on c at its first corner, the box on b at its second.
  const streams = [
    { flow: water.from_a_l_s, small: 0, corner: 0, cornerC: 1 },
    { flow: water.from_b_l_s, small: 1, corner: 1, cornerC: 0 },
  ].flatMap(({ flow, small, corner, cornerC }) => {
    if (flow === 0) return [];
    const run = flow > 0 ? streamIn(onC, cornerC, levels[2]) : streamIn(placed[small], corner, levels[small]);
    return run ? [{ small, run, wide: 2 + 4 * Math.abs(flow) }] : [];
  });
  const [far, top, near] = [onA[0], onA[1], onB[1]];
  const triangle = [far, top, near];
  const centre = middleOf(triangle);
  const letters = [onA, onB, onC].map((box, i) => {
    const middle: Point = [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2];
    const [x, y] = [centre[0] - middle[0], centre[1] - middle[1]];
    const inwards = 9 / scale / Math.hypot(x, y);
    return { name: "abc"[i], place: at([middle[0] + inwards * x, middle[1] + inwards * y]) };
  });
  return (
    <svg
      viewBox={`0 0 ${WHEEL.width} ${WHEEL.height}`}
      role="img"
      aria-label={t("experiments.pythagoras.view_wheel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={WHEEL.x} cy={WHEEL.y} r={WHEEL.board} fill="currentColor" fillOpacity={0.07} stroke="currentColor" />
      {placed.map((box, i) =>
        litres[i] > 0 ? (
          <polygon key={i} points={points(below(box, levels[i]))} fill={hue(WATER_HUE)} fillOpacity={0.45} />
        ) : null,
      )}
      {streams.map(({ small, run, wide }) => {
        const [[x1, y1], [x2, y2]] = run.map(at);
        return (
          <line
            key={small}
            x1={x1.toFixed(1)}
            y1={y1.toFixed(1)}
            x2={x2.toFixed(1)}
            y2={y2.toFixed(1)}
            stroke={hue(WATER_HUE)}
            strokeWidth={wide.toFixed(1)}
            strokeOpacity={0.7}
            strokeLinecap="round"
          />
        );
      })}
      {placed.map((box, i) => (
        <polygon
          key={i}
          points={points(box)}
          fill="none"
          stroke={i === 2 ? "currentColor" : hue(i === 0 ? A_HUE : B_HUE)}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      ))}
      <polygon points={points(triangle)} fill="currentColor" fillOpacity={0.18} />
      <polyline
        points={points(cornerMark(top, far, near, setup.angle_deg === 90))}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[near, far].map((corner, i) => {
        const [x, y] = at(corner);
        return (
          <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={3.5} fill={hue(WATER_HUE)} stroke="currentColor" />
        );
      })}
      <g fontSize={13} textAnchor="middle" className="fill-current">
        {letters.map(({ name, place: [x, y] }) => (
          <text key={name} x={x.toFixed(1)} y={(y + 4.5).toFixed(1)} fontStyle="italic" fontWeight={700}>
            {name}
          </text>
        ))}
        {placed.map((box, i) => {
          const [x, y] = at(middleOf(box));
          return (
            <text key={i} x={x.toFixed(1)} y={(y + 4.5).toFixed(1)} {...HALO}>
              {`${formatNumber(litres[i], 2, locale)}\u00a0L`}
            </text>
          );
        })}
      </g>
    </svg>
  );
}

/** The chart's frame in its own units, and its scale: percent from below to above. */
const CHART = { width: 360, height: 196, left: 48, right: 346, top: 30, base: 164, least: 50, most: 200 } as const;

/** The water of the two boxes as a share of the third one's room, over the angle between the two sides. */
export function ShareChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.pythagoras.chart.${key}`);
  const [least, most] = ANGLE_DEG;
  const x = (angle: number) => CHART.left + ((angle - least) / (most - least)) * (CHART.right - CHART.left);
  const y = (share: number) =>
    CHART.base - ((share - CHART.least) / (CHART.most - CHART.least)) * (CHART.base - CHART.top);
  const share = (angle: number) => figures({ ...setup, angle_deg: angle }).share_percent;
  const curve = Array.from({ length: most - least + 1 }, (_, i) => least + i)
    .map((angle) => `${x(angle).toFixed(1)},${y(share(angle)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pythagoras.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(100)} x2={CHART.right} y2={y(100)} stroke="currentColor" strokeDasharray="4 4" />
      <line x1={x(90)} y1={CHART.top} x2={x(90)} y2={CHART.base} stroke="currentColor" strokeDasharray="4 4" />
      <polyline points={curve} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      <circle
        cx={x(setup.angle_deg)}
        cy={y(share(setup.angle_deg))}
        r={5.5}
        fill={hue(WATER_HUE)}
        stroke="currentColor"
      />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {w("axis_share")}
        </text>
        {[50, 100, 150, 200].map((value) => (
          <text key={value} x={CHART.left - 6} y={y(value) + 4} textAnchor="end">
            {`${formatNumber(value, 0, locale)}\u00a0%`}
          </text>
        ))}
        {[60, 90, 120].map((value) => (
          <text key={value} x={x(value)} y={CHART.base + 15} textAnchor={value === 120 ? "end" : "middle"}>
            {`${value}°`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 5} textAnchor="middle">
          {w("axis_angle")}
        </text>
        <text x={CHART.right - 4} y={y(178)} textAnchor="end">
          {w("too_much")}
        </text>
        <text x={CHART.left + 8} y={y(62)}>
          {w("too_little")}
        </text>
      </g>
    </svg>
  );
}

/** The shear's drawing in its own units: the page's triangle of 30, 40 and 50 cm, its near end and the scale. */
const SHEAR = { width: 360, height: 306, x: 124, y: 184, perCm: 2.35 } as const;

/** The two squares on the short sides of a right triangle, `stage` 0 to 3 on their way into the square on the long side. */
export function ShearView({ a, b, stage }: { a: number; b: number; stage: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const squares = sheared(a, b, stage);
  const long = Math.hypot(a, b);
  const at = ([x, y]: Point): Point => [SHEAR.x + SHEAR.perCm * x, SHEAR.y - SHEAR.perCm * y];
  const points = (polygon: Polygon) =>
    polygon
      .map(at)
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" ");
  const corner: Point = [(b * b) / long, (a * b) / long];
  const areas = [a * a, b * b];
  return (
    <svg
      viewBox={`0 0 ${SHEAR.width} ${SHEAR.height}`}
      role="img"
      aria-label={t("experiments.pythagoras.view_shear")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={points([
          [0, 0],
          [long, 0],
          [long, -long],
          [0, -long],
        ])}
        fill="none"
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <polygon points={points([[0, 0], [long, 0], corner])} fill="currentColor" fillOpacity={0.2} />
      {squares.map((square, i) => (
        <polygon
          key={i}
          points={points(square)}
          fill={hue(i === 0 ? A_HUE : B_HUE)}
          fillOpacity={0.4}
          stroke={hue(i === 0 ? A_HUE : B_HUE)}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {squares.map((square, i) => {
          const [x, y] = at(middleOf(square));
          return (
            <text key={i} y={(y - 2).toFixed(1)} {...HALO} strokeWidth={3}>
              <tspan x={x.toFixed(1)}>{formatNumber(areas[i], 0, locale)}</tspan>
              <tspan x={x.toFixed(1)} dy={14}>
                cm²
              </tspan>
            </text>
          );
        })}
      </g>
    </svg>
  );
}
