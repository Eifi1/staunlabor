/**
 * The drawings of the spinning plate's page: `SceneView`, `AxisView`, `NeededChart`.
 *
 * Apart from `spinningplate-page.tsx` (the size limits): the page holds the state and the play, `spinningplate-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/spinningplate.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, STICKING, tiltDeg, turning, type Motion, type Plate, type Shape } from "./simulate/spinningplate";
import { STAGE, VIEW_FRAME } from "./stage";

const PLATE_HUE = 0;
const MARK_HUE = 1;
/** The scene in its own units: the stick's point and foot, 600 units a metre, seen from 14.5° above the level. */
const SCENE = { width: 400, height: 288, x: 200, tip: 104, foot: 212, perM: 600, sin: 0.25, cos: 0.968 };
/** How far under the point the ground lies, in metres. */
const DROP_M = (SCENE.foot - SCENE.tip) / (SCENE.perM * SCENE.cos);
/** Up to here the painted dot is drawn; faster it would only flicker. */
const DOT_TURNS_S = 6;
/** Round the rim. */
const ROUND = Array.from({ length: 48 }, (_, k) => (k * Math.PI) / 24);
/** The lean at which the plate slides off, in degrees. */
const LIMIT_DEG = (Math.atan(STICKING) * 180) / Math.PI;

type Point = readonly [number, number, number];

/** A point in space, metres from the stick's point (x right, y away, z up), on the drawing. */
const project = ([x, y, z]: Point): [number, number] => [
  SCENE.x + SCENE.perM * x,
  SCENE.tip - SCENE.perM * (z * SCENE.cos + y * SCENE.sin),
];

const path = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** The plate in space: `at(r, angle)` a point of it, r metres from its middle; `gone` seconds after it slid off it lies on the ground. */
function placed(plate: Plate, motion: Motion, gone: number) {
  const fallen = Math.min(1, (4.9 * gone ** 2) / DROP_M);
  const [ex, ey] = motion.axis;
  const level = Math.hypot(ex, ey) || 1;
  // It tips back to level as it falls, and slides off towards the side it leaned to.
  const [x, y] = [ex * (1 - fallen), ey * (1 - fallen)];
  const z = Math.sqrt(1 - x * x - y * y);
  const aside = fallen * Math.min(plate.radius_m + 0.01, 0.32 - plate.radius_m);
  const h = plate.height_m * (1 - fallen);
  const middle: Point = [h * x + (aside * ex) / level, h * y + (aside * ey) / level, h * z - fallen * DROP_M];
  const long = Math.sqrt(1 - x * x);
  const u: Point = [long, (-x * y) / long, (-x * z) / long];
  const v: Point = [0, z / long, -y / long];
  const at = (r: number, angle: number): [number, number] => {
    const [c, s] = [r * Math.cos(angle), r * Math.sin(angle)];
    return project([middle[0] + c * u[0] + s * v[0], middle[1] + c * u[1] + s * v[1], middle[2] + c * u[2] + s * v[2]]);
  };
  return { at, middle: project(middle) };
}

/**
 * The plate on its stick, seen a little from above, to scale: the rim, the hollow that sits on the stick's point, a dot painted on it
 * and its centre of mass; the turns a second and the lean in words.
 */
export function SceneView({
  plate,
  motion,
  turned,
  gone,
}: {
  plate: Plate;
  motion: Motion;
  /** Turns made since the start, for the painted dot. */
  turned: number;
  gone: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.spinningplate.scene.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { at, middle } = placed(plate, motion, gone);
  const turns = turning(plate, motion);
  const spin = 2 * Math.PI * turned;
  const hoop = plate.shape === "hoop";
  const [dotX, dotY] = at(0.8 * plate.radius_m, spin);
  const inner = 0.2 * plate.radius_m;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spinningplate.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={20} y1={SCENE.foot} x2={SCENE.width - 20} y2={SCENE.foot} stroke="currentColor" strokeOpacity={0.4} />
      <polygon
        points={`${SCENE.x},${SCENE.tip} ${SCENE.x + 3},${SCENE.tip + 10} ${SCENE.x + 3},${SCENE.foot} ${SCENE.x - 3},${SCENE.foot} ${SCENE.x - 3},${SCENE.tip + 10}`}
        className="fill-current"
      />
      <polygon
        points={path(ROUND.map((angle) => at(plate.radius_m, angle)))}
        fill={hue(PLATE_HUE)}
        fillOpacity={hoop ? 0.08 : 0.3}
        stroke={hue(PLATE_HUE)}
        strokeWidth={hoop ? 6 : 2}
      />
      <polygon
        points={path(ROUND.map((angle) => at(inner, angle)))}
        fill="none"
        stroke={hue(PLATE_HUE)}
        strokeWidth={1.5}
      />
      {gone === 0 &&
        [0, 1, 2, 3].map((k) => {
          const [x, y] = at(inner, spin + (k * Math.PI) / 2);
          return <line key={k} x1={x} y1={y} x2={SCENE.x} y2={SCENE.tip} stroke={hue(PLATE_HUE)} strokeWidth={1.5} />;
        })}
      {turns <= DOT_TURNS_S && <circle cx={dotX} cy={dotY} r={5} fill={hue(MARK_HUE)} />}
      <circle cx={middle[0]} cy={middle[1]} r={4} className="fill-current" stroke="var(--bg-surface-2)" />
      <text x={12} y={277} fontSize={12} className="fill-current">
        {`${n(turns, 2)} ${s("turns")}`}
      </text>
      {/* Off the stick the plate levels out in the drawing alone: the tilt it slid off at would contradict it. */}
      {gone === 0 && (
        <text x={SCENE.width - 12} y={277} fontSize={12} textAnchor="end" className="fill-current">
          {`${s("tilt")} ${n(tiltDeg(motion), 1)}°`}
        </text>
      )}
    </svg>
  );
}

/** The axis from above: the middle is upright, the lean grows evenly outwards up to the circle where the plate slides off. */
const AXIS = { width: 400, height: 220, x: 108, y: 110, r: 92, words: 220 };

/** Where the plate's axis points, seen from above, with its way in the last seconds. */
export function AxisView({ motion, trail }: { motion: Motion; trail: readonly Motion[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.spinningplate.axis.${key}`, o);
  const spot = (m: Motion): [number, number] => {
    const level = Math.hypot(m.axis[0], m.axis[1]) || 1;
    const far = (AXIS.r * Math.min(LIMIT_DEG, tiltDeg(m))) / LIMIT_DEG;
    return [AXIS.x + (far * m.axis[0]) / level, AXIS.y - (far * m.axis[1]) / level];
  };
  const [x, y] = spot(motion);
  const line = (row: number, key: string, o?: Record<string, string>) => (
    <text x={AXIS.words + 24} y={74 + row * 30} fontSize={12} className="fill-current">
      {s(key, o)}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${AXIS.width} ${AXIS.height}`}
      role="img"
      aria-label={t("experiments.spinningplate.view_axis")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={AXIS.x}
        cy={AXIS.y}
        r={AXIS.r}
        fill="none"
        stroke="currentColor"
        strokeDasharray="5 4"
        strokeWidth={2}
      />
      <path d={`M ${AXIS.x - 6} ${AXIS.y} h 12 M ${AXIS.x} ${AXIS.y - 6} v 12`} stroke="currentColor" />
      <polyline points={path([...trail, motion].map(spot))} fill="none" stroke={hue(PLATE_HUE)} strokeWidth={2} />
      <circle cx={x} cy={y} r={5} fill={hue(MARK_HUE)} />
      <path d={`M ${AXIS.words + 2} 70 h 12 M ${AXIS.words + 8} 64 v 12`} stroke="currentColor" />
      {line(0, "upright")}
      <circle cx={AXIS.words + 8} cy={100} r={5} fill={hue(MARK_HUE)} />
      {line(1, "now")}
      <line
        x1={AXIS.words}
        y1={130}
        x2={AXIS.words + 17}
        y2={130}
        stroke="currentColor"
        strokeDasharray="5 4"
        strokeWidth={2}
      />
      {line(2, "limit", { limit: formatNumber(LIMIT_DEG, 0, locale) })}
    </svg>
  );
}

/** The trick's chart: the centre of mass from 3 cm under the point to 5 cm over it, the needed turns from naught to 2.5 a second. */
const CHART = { width: 400, height: 240, left: 36, right: 388, top: 34, base: 188, low: -3, high: 5, most: 2.5 };
const MARKED = [1, 2, 4] as const;
const HEIGHTS = Array.from({ length: 101 }, (_, k) => (k * CHART.high) / 100);

/** The turns a second a plate of the page's width needs, over the height of its centre of mass: for a disc and for a hoop. */
export function NeededChart({ plate }: { plate: Plate }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.spinningplate.chart.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const needed = (cm: number, shape: Shape) => figures({ ...plate, height_m: cm / 100, shape }, 0).needed_turns_s;
  const x = (cm: number) => CHART.left + ((cm - CHART.low) / (CHART.high - CHART.low)) * (CHART.right - CHART.left);
  const y = (turns: number) => CHART.base - (turns / CHART.most) * (CHART.base - CHART.top);
  const curve = (shape: Shape) =>
    path([[x(CHART.low), y(0)], ...HEIGHTS.map((cm): [number, number] => [x(cm), y(needed(cm, shape))])]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spinningplate.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(0)} y1={CHART.top + 14} x2={x(0)} y2={CHART.base} stroke="currentColor" strokeDasharray="5 4" />
      {[-2, 0, 2, 4].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {n(v, 0)}
        </text>
      ))}
      {[0, 1, 2].map((v) => (
        <text key={v} x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {n(v, 0)}
        </text>
      ))}
      <text x={8} y={16} fontSize={12} className="fill-current">
        {c("turns")}
      </text>
      <text x={CHART.width / 2} y={CHART.height - 12} fontSize={12} textAnchor="middle" className="fill-current">
        {c("height")}
      </text>
      <text
        x={(x(CHART.low) + x(0)) / 2}
        y={CHART.base - 10}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {c("hangs")}
      </text>
      <polyline points={curve("disc")} fill="none" stroke={hue(PLATE_HUE)} strokeWidth={2.5} />
      <polyline points={curve("hoop")} fill="none" stroke={hue(MARK_HUE)} strokeWidth={2.5} strokeDasharray="8 4" />
      <text
        x={CHART.right}
        y={y(needed(CHART.high, "disc")) - 8}
        fontSize={12}
        textAnchor="end"
        className="fill-current"
      >
        {c("disc")}
      </text>
      <text
        x={CHART.right}
        y={y(needed(CHART.high, "hoop")) + 28}
        fontSize={12}
        textAnchor="end"
        className="fill-current"
      >
        {c("hoop")}
      </text>
      {MARKED.map((cm) => (
        <g key={cm}>
          <circle cx={x(cm)} cy={y(needed(cm, "disc"))} r={5} fill={hue(PLATE_HUE)} />
          <text x={x(cm) - 8} y={y(needed(cm, "disc")) - 7} fontSize={12} textAnchor="end" className="fill-current">
            {n(needed(cm, "disc"), 2)}
          </text>
        </g>
      ))}
    </svg>
  );
}
