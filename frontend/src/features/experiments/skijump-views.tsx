/**
 * The drawings of the ski jump: `SceneView`, `CloseView`, `TrickView`.
 *
 * The page (`skijump-page.tsx`) holds the state and the play, `skijump-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/skijump.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  ground,
  HILL,
  K_M,
  lengthM,
  SPEED_M_S,
  type Flyer,
  type Jump,
  type JumpFigures,
  type Moment,
} from "./simulate/skijump";
import { momentAt } from "./skijump-way";
import { STAGE, VIEW_FRAME } from "./stage";

const PATH_HUE = 1;
const GROUND_HUE = 2;
const INTO_HUE = 3;

const NBSP = "\u00a0";
const radians = (deg: number) => (deg * Math.PI) / 180;

/** The scene in its own units: units a metre, where the table's edge is drawn, and what is seen of the in-run and the run-out, m. */
const SCENE = { width: 600, height: 300, scale: 2.83, x0: 62, y0: 34, inRun: 22, far: 190 };
const TABLE = Math.tan(radians(11.5));
/** The jumper is drawn this many times too large, or he would be five units tall. */
const LARGER = 4;
/** In flight the skis stand this much steeper than the path, reached after this time, s: the glide's angle in the study of 2025. */
const SKI = { attack: 31, after: 0.5 };
/** A ground of the reader's own is drawn this far before and past the touchdown, m. */
const OWN = { before: 8, past: 34 };

const at = (x: number, z: number) => ({ x: SCENE.x0 + SCENE.scale * x, y: SCENE.y0 - SCENE.scale * z });
const pointsOf = (list: readonly { x: number; y: number }[]) =>
  list.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The in-run's end, the table and the hill down to the run-out, every other metre, closed below the drawing. */
const HILL_POINTS = (() => {
  const slope = Array.from({ length: SCENE.far / 2 + 1 }, (_, i) => at(2 * i, ground(2 * i)[0]));
  const top = [at(-SCENE.inRun, SCENE.inRun * TABLE), at(0, 0)];
  const deep = SCENE.height + 400;
  return pointsOf([{ x: top[0].x, y: deep }, ...top, ...slope, { x: at(SCENE.far, 0).x, y: deep }]);
})();

/** The three named points of the slope, m from the table's edge. */
const NAMED = [
  { name: "P", x: HILL.p_m[0], z: HILL.p_m[1] },
  { name: "K", x: K_M[0], z: K_M[1] },
  { name: "L", x: HILL.l_m[0], z: HILL.l_m[1] },
];

/** A stroke across the slope at P, K and L, and the letter in the ground under it. */
function Marks() {
  return (
    <g>
      {NAMED.map(({ name, x, z }) => {
        const spot = at(x, z);
        const slope = radians(ground(x)[1]);
        const [across, down] = [-Math.sin(slope), Math.cos(slope)];
        return (
          <g key={name}>
            <line
              x1={spot.x - 5 * across}
              y1={spot.y - 5 * down}
              x2={spot.x + 5 * across}
              y2={spot.y + 5 * down}
              stroke="currentColor"
              strokeWidth={2}
            />
            <text
              x={spot.x + 17 * across}
              y={spot.y + 17 * down + 6}
              fontSize={16}
              textAnchor="middle"
              className="fill-current"
            >
              {name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The jumper from the side, a sketch: skis and body, folded forwards in flight, upright once he is down. */
function Jumper({ now, slope }: { now: Moment; slope: number | null }) {
  const spot = at(now.x_m, now.z_m);
  const glides = Math.min(1, now.t_s / SKI.after);
  const skis = slope === null ? SKI.attack * glides - now.path_deg : -slope;
  const body = slope === null ? skis + 75 - 55 * glides : 78;
  const size = SCENE.scale * LARGER;
  const hip = { x: 0.85 * Math.cos(radians(body)), y: 0.85 * Math.sin(radians(body)) };
  // The trunk leans a little further forwards than the legs.
  const trunk = radians(body - 12);
  const neck = { x: hip.x + 0.6 * Math.cos(trunk), y: hip.y + 0.6 * Math.sin(trunk) };
  const head = { x: neck.x + 0.2 * Math.cos(trunk), y: neck.y + 0.2 * Math.sin(trunk) };
  return (
    <g
      transform={`translate(${spot.x} ${spot.y}) scale(${size} ${-size})`}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      className="text-primary"
    >
      <line x1={-0.95} x2={1.45} y1={0} y2={0} strokeWidth={0.13} transform={`rotate(${skis})`} />
      <path d={`M0,0 L${hip.x},${hip.y} L${neck.x},${neck.y}`} strokeWidth={0.24} />
      <circle cx={head.x} cy={head.y} r={0.17} strokeWidth={0.02} className="fill-current" />
    </g>
  );
}

/**
 * The hill from the side, to scale but for the jumper: the table, the slope with its points P, K and L, the path (dashed), the jumper now,
 * the length once he is down and, where the reader has set one, the other ground at the touchdown.
 */
export function SceneView({
  jump,
  way,
  shown,
  clock,
}: {
  jump: Jump;
  way: readonly Moment[];
  shown: JumpFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = way[way.length - 1];
  const down = at(end.x_m, end.z_m);
  const landed = clock >= shown.flight_s;
  const [run, fall] = [Math.cos(radians(jump.ground_deg)), Math.sin(radians(jump.ground_deg))];
  const own = (far: number) => at(end.x_m + far * run, end.z_m - far * fall);
  const [from, to] = [own(-OWN.before), own(OWN.past)];
  const right = SCENE.width - 16;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.skijump.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={HILL_POINTS} fill="currentColor" fillOpacity={0.22} />
      <Marks />
      {jump.surface === "own" && (
        <line
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          stroke={hue(GROUND_HUE)}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      <polyline
        points={pointsOf(way.map(({ x_m, z_m }) => at(x_m, z_m)))}
        fill="none"
        stroke={hue(PATH_HUE)}
        strokeWidth={1.8}
        strokeDasharray="6 5"
      />
      <Jumper now={momentAt(way, clock)} slope={landed ? shown.slope_deg : null} />
      {landed && (
        <text x={down.x + 26} y={down.y - 22} fontSize={18} className="fill-current text-primary">
          {`${formatNumber(shown.length_m, 0, locale)}${NBSP}m`}
        </text>
      )}
      <path d={`M${right - 20 * SCENE.scale},16 v6 H${right} v-6`} fill="none" stroke="currentColor" />
      <text x={right - 20 * SCENE.scale - 8} y={24} fontSize={16} textAnchor="end" className="fill-current">
        {`20${NBSP}m`}
      </text>
    </svg>
  );
}

/** The close view in its own units: where the speed's arrow ends, units per m/s, the ground's foot, and the step beside it. */
const CLOSE = { width: 340, height: 232, x: 150, y: 150, speed: 3.4, left: 8, right: 196, base: 190 };
const STEP = { left: 214, right: 274, middle: 244, most: 40, room: 162, person: 1.9 };

interface Spot {
  x: number;
  y: number;
}

/** An arrow, its head no longer than half of it. */
function Arrow({ from, to, hue, width }: { from: Spot; to: Spot; hue: string; width: number }) {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  if (long < 0.5) return null;
  const [dx, dy] = [(to.x - from.x) / long, (to.y - from.y) / long];
  const head = Math.min(9, long / 2);
  const neck = { x: to.x - head * dx, y: to.y - head * dy };
  const side = head / 2;
  return (
    <g>
      <line x1={from.x} y1={from.y} x2={neck.x} y2={neck.y} stroke={hue} strokeWidth={width} />
      <polygon
        points={pointsOf([
          to,
          { x: neck.x - side * dy, y: neck.y + side * dx },
          { x: neck.x + side * dy, y: neck.y - side * dx },
        ])}
        fill={hue}
      />
    </g>
  );
}

/** Somebody on the step from which a fall is as hard, both to one scale, the step's height beside it. */
function AsHard({ height }: { height: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const scale = Math.min(STEP.most, STEP.room / (height + STEP.person));
  const top = CLOSE.base - height * scale;
  return (
    <g>
      <line x1={206} x2={332} y1={CLOSE.base} y2={CLOSE.base} stroke="currentColor" />
      <rect
        x={STEP.left}
        y={top}
        width={STEP.right - STEP.left}
        height={height * scale}
        fill={hue(INTO_HUE)}
        fillOpacity={0.5}
      />
      <g
        transform={`translate(${STEP.middle} ${top}) scale(${scale} ${-scale})`}
        stroke="currentColor"
        strokeWidth={0.13}
        strokeLinecap="round"
        fill="none"
        className="text-primary"
      >
        <path d="M-0.16,0.07 L0,0.85 L0.16,0.07 M0,0.85 V1.4 M-0.28,0.85 L0,1.32 L0.28,0.85" />
        <circle cx={0} cy={1.6} r={0.14} strokeWidth={0.02} className="fill-current" />
      </g>
      <path d={`M280,${CLOSE.base} V${top}`} fill="none" stroke="currentColor" />
      <text x={286} y={(CLOSE.base + top) / 2 + 2} fontSize={11.5} className="fill-current text-primary">
        {`${formatNumber(height, height < 10 ? 2 : 1, locale)}${NBSP}m`}
      </text>
    </g>
  );
}

/**
 * The touchdown near to: the speed (its arrow ends at the ground) and its two parts, along the ground and into it, and beside them somebody
 * on a step from which a fall onto level ground is as hard.
 */
export function CloseView({ shown }: { shown: JumpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.skijump.close.${key}`);
  const [path, slope] = [radians(shown.path_deg), radians(shown.slope_deg)];
  const touch = { x: CLOSE.x, y: CLOSE.y };
  const back = (long: number, angle: number) => ({
    x: CLOSE.x - CLOSE.speed * long * Math.cos(angle),
    y: CLOSE.y - CLOSE.speed * long * Math.sin(angle),
  });
  const start = back(shown.speed_m_s, path);
  const foot = back(shown.along_m_s, slope);
  const on = (x: number) => ({ x, y: CLOSE.y + (x - CLOSE.x) * Math.tan(slope) });
  const surface = [on(CLOSE.left), on(CLOSE.right)];
  const rows = [
    { key: "along", value: shown.along_m_s, fill: hue(GROUND_HUE), y: 208 },
    { key: "into", value: shown.into_m_s, fill: hue(INTO_HUE), y: 224 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CLOSE.width} ${CLOSE.height}`}
      role="img"
      aria-label={t("experiments.skijump.view_close")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={pointsOf([{ x: CLOSE.left, y: CLOSE.base }, ...surface, { x: CLOSE.right, y: CLOSE.base }])}
        fill="currentColor"
        fillOpacity={0.22}
      />
      <Arrow from={foot} to={touch} hue={hue(GROUND_HUE)} width={3} />
      <Arrow from={start} to={touch} hue="currentColor" width={2} />
      <Arrow from={start} to={foot} hue={hue(INTO_HUE)} width={3} />
      {rows.map(({ key, value, fill, y }) => (
        <g key={key}>
          <rect x={8} y={y - 9} width={10} height={10} fill={fill} />
          <text x={24} y={y} fontSize={10.5} className="fill-current">
            {`${words(key)} ${formatNumber(value, 1, locale)}${NBSP}m/s`}
          </text>
        </g>
      ))}
      <text x={332} y={16} fontSize={10.5} textAnchor="end" className="fill-current">
        {words("step")}
      </text>
      <AsHard height={shown.height_m} />
    </svg>
  );
}

/** The trick's chart in its own units, and its ends: lengths in m, heights of a fall in m. */
const CHART = { width: 340, height: 230, left: 30, right: 328, top: 34, base: 184, from: 20, to: 150, high: 3.5 };
const CURVE_POINTS = 70;
/** What FIS plans with at K and L, m (Gasser, 2008). */
const PLANNED = [
  { name: "K", length: lengthM(K_M[0], K_M[1]), height: 0.9 },
  { name: "L", length: lengthM(HILL.l_m[0], HILL.l_m[1]), height: 1.6 },
];

/** How hard the landings are on the hill as built, from the slowest take-off to the fastest. */
function landings(flyer: Flyer) {
  const [slow, fast] = SPEED_M_S;
  return Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
    const speed_m_s = i === CURVE_POINTS ? fast : slow + ((fast - slow) * i) / CURVE_POINTS;
    return figures({ speed_m_s, flyer, surface: "hill", ground_deg: 0 });
  });
}

/** The height of the fall that is as hard over the length of the jump, for two groups of jumpers; P, K and L, and what FIS plans with. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.skijump.trick.${key}`);
  const second = useMemo(() => landings("second"), []);
  const first = useMemo(() => landings("first"), []);
  const x = (m: number) => CHART.left + ((m - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / CHART.high) * (CHART.base - CHART.top);
  const line = (list: readonly JumpFigures[]) => pointsOf(list.map((f) => ({ x: x(f.length_m), y: y(f.height_m) })));
  const names = [{ name: "P", length: lengthM(HILL.p_m[0], HILL.p_m[1]) }, ...PLANNED];
  const rows = [
    { key: "second", y: 54, dash: undefined },
    { key: "first", y: 70, dash: "5 4" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.skijump.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 1, 2, 3].map((m) => (
        <text key={m} x={CHART.left - 6} y={y(m) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={6} y={16} fontSize={10.5} className="fill-current">
        {`${words("axis")} (m)`}
      </text>
      {[50, 100, 150].map((m) => (
        <text key={m} x={x(m)} y={CHART.base + 15} fontSize={10.5} textAnchor="middle" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 32} fontSize={10.5} textAnchor="end" className="fill-current">
        {`${words("length")} (m)`}
      </text>
      {names.map(({ name, length }) => (
        <g key={name}>
          <line
            x1={x(length)}
            x2={x(length)}
            y1={CHART.top}
            y2={CHART.base}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="2 4"
          />
          <text x={x(length)} y={CHART.top - 5} fontSize={10.5} textAnchor="middle" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <polyline points={line(first)} fill="none" stroke={hue(PATH_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <polyline points={line(second)} fill="none" stroke={hue(PATH_HUE)} strokeWidth={2.2} />
      {PLANNED.map(({ name, length, height }) => (
        <circle key={name} cx={x(length)} cy={y(height)} r={5.5} fill="none" stroke={hue(INTO_HUE)} strokeWidth={2} />
      ))}
      {rows.map(({ key, y: row, dash }) => (
        <g key={key}>
          <line
            x1={48}
            x2={74}
            y1={row - 4}
            y2={row - 4}
            stroke={hue(PATH_HUE)}
            strokeWidth={2.2}
            strokeDasharray={dash}
          />
          <text x={80} y={row} fontSize={10.5} className="fill-current">
            {words(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
