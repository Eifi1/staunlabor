/**
 * The drawings of the walking crank's page: `WalkerView`, `HandoverChart`, `PathView`.
 *
 * Apart from `strider-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `strider-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/strider.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  crankOffsets,
  feet,
  footPath,
  gait,
  NEAR,
  pose,
  STEPS,
  type Gait,
  type Part,
  type Point,
  type Pose,
  type Walker,
} from "./simulate/strider";
import { STAGE, VIEW_FRAME } from "./stage";

/** One colour a crank, and that of the part the reader is changing. */
const CRANK_HUES = [2, 0, 3] as const;
const CHOSEN_HUE = 1;

/** The scene: the body's middle, the ground's height, a centimetre's length, the stones' spacing in cm. */
const SCENE = { width: 560, height: 360, cx: 280, ground: 336, scale: 2.3, stones: 20 } as const;
/** How high the hip is drawn where the leg never closes, cm. */
const HIP_CM = 92;

/** A walker worked out for a whole turn: the foot's path and the walk, none where the crank sticks. */
export interface Stride {
  path: (Point | null)[];
  walk: Gait | null;
}

export function strideOf(w: Walker): Stride {
  const path = footPath(w);
  return { path, walk: path.includes(null) ? null : gait(path as Point[], w.legs) };
}

/** How far the body has come and how high its hip is, `turnDeg` after the start, between two steps in proportion. */
export function placeAt({ walk }: Stride, turnDeg: number): { way: number; hip: number } | null {
  if (!walk) return null;
  const at = (turnDeg / 360) * STEPS;
  const turns = Math.floor(at / STEPS);
  const step = Math.min(STEPS - 1, Math.floor(at - turns * STEPS));
  const part = at - turns * STEPS - step;
  const next = step + 1 < STEPS ? walk.way[step + 1] : walk.advance;
  const hipNext = walk.hip[(step + 1) % STEPS];
  return {
    way: turns * walk.advance + walk.way[step] + part * (next - walk.way[step]),
    hip: walk.hip[step] + part * (hipNext - walk.hip[step]),
  };
}

const at = ([x, y]: Point) => `${x.toFixed(2)},${(-y).toFixed(2)}`;
const outline = (points: readonly Point[]) => `M${points.map(at).join(" L")}`;

/** The foot's path, broken where the rods do not reach, closed where they always do. */
const trail = (path: readonly (Point | null)[]) =>
  path.map((p, k) => (p ? `${k > 0 && path[k - 1] ? "L" : "M"}${at(p)}` : "")).join(" ") +
  (path.includes(null) ? "" : " Z");

/** The two ends of a part on the leg; `a` and `l` lie beside and under the axle. */
function endsOf(part: Part, leg: Pose): readonly [Point, Point] {
  const axle: Point = [0, 0];
  const corner: Point = [leg.pivot[0], 0];
  const ends: Readonly<Record<Part, readonly [Point, Point]>> = {
    a: [corner, axle],
    b: [leg.pivot, leg.upper],
    c: [leg.pivot, leg.knee],
    d: [leg.pivot, leg.outer],
    e: [leg.upper, leg.outer],
    f: [leg.outer, leg.heel],
    g: [leg.knee, leg.heel],
    h: [leg.heel, leg.foot],
    i: [leg.knee, leg.foot],
    j: [leg.pin, leg.upper],
    k: [leg.pin, leg.knee],
    l: [corner, leg.pivot],
    m: [axle, leg.pin],
  };
  return ends[part];
}

/** One leg in centimetres round the crank's axle: its two stiff triangles and the four rods that move them. */
function Leg({ leg, colour, faint, down }: { leg: Pose; colour: string; faint: boolean; down: boolean }) {
  const { pivot, pin, upper, outer, knee, heel, foot } = leg;
  return (
    <g opacity={faint ? 0.4 : 1} stroke={colour} strokeWidth={faint ? 1.1 : 1.6} strokeLinejoin="round" fill="none">
      <path d={`${outline([pivot, upper, outer])} Z`} fill={colour} fillOpacity={0.15} />
      <path d={`${outline([knee, heel, foot])} Z`} fill={colour} fillOpacity={0.15} />
      <path d={`${outline([upper, pin, knee, pivot])} ${outline([outer, heel])}`} />
      {[pin, upper, outer, knee, heel].map((joint, n) => (
        <circle key={n} cx={joint[0]} cy={-joint[1]} r={1.2} fill={colour} />
      ))}
      {down && <circle cx={foot[0]} cy={-foot[1]} r={2.4} fill={colour} />}
    </g>
  );
}

/** The part the reader is changing, thick on the first leg, with its letter beside it. */
function Chosen({ part, leg }: { part: Part; leg: Pose }) {
  const hue = useChartHue();
  const [p, q] = endsOf(part, leg);
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const [x, y] = [(p[0] + q[0]) / 2 - (4.5 * (q[1] - p[1])) / long, (p[1] + q[1]) / 2 + (4.5 * (q[0] - p[0])) / long];
  return (
    <g>
      <path d={outline([p, q])} stroke={hue(CHOSEN_HUE)} strokeWidth={2.8} strokeLinecap="round" />
      <text
        x={x}
        y={-y + 2.2}
        textAnchor="middle"
        fontSize={7}
        fontWeight={700}
        fill={hue(CHOSEN_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.6}
        paintOrder="stroke"
      >
        {part}
      </text>
    </g>
  );
}

/** The ground: a line, and stones that pass as the body walks to the left; every fifth stands higher. */
function Ground({ way }: { way: number }) {
  const { width, cx, ground, scale, stones } = SCENE;
  const half = cx / scale;
  const first = Math.ceil((-half - way) / stones);
  const count = Math.floor((half - way) / stones) - first + 1;
  return (
    <g stroke="currentColor">
      <line x1={0} y1={ground} x2={width} y2={ground} strokeWidth={2} />
      {Array.from({ length: count }, (_, n) => {
        const stone = first + n;
        const x = cx + (stone * stones + way) * scale;
        return (
          <line key={stone} x1={x} y1={ground} x2={x} y2={ground + (stone % 5 === 0 ? 16 : 8)} strokeWidth={1.5} />
        );
      })}
    </g>
  );
}

/** Every leg of the walker with its crank `turnDeg` round: where it stands, its colour, whether it is the first. */
function legsAt(w: Walker, turnDeg: number, sticks: boolean) {
  // A crank that sticks takes its one leg with it: the others would need angles no leg has.
  const offsets = sticks ? [0] : crankOffsets(w.legs);
  return offsets.flatMap((offset, crank) => {
    const turn = turnDeg + (offset * 360) / STEPS;
    const here = { crank, mirrored: false, leg: pose(w, turn) };
    return w.legs > 1 && !sticks ? [{ crank, mirrored: true, leg: pose(w, 180 - turn) }, here] : [here];
  });
}

/**
 * The walker from the side: the body with the crank and its two fixed pivots,
 * every leg in its crank's colour (all but the first faint, the mirrored ones
 * behind), a dot under each foot on the ground, the first foot's path round the
 * body, the part being changed with its letter, and the ground going by.
 */
export function WalkerView({
  walker,
  stride,
  turnDeg,
  part = null,
}: {
  walker: Walker;
  stride: Stride;
  turnDeg: number;
  part?: Part | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, cx, ground, scale } = SCENE;
  const sticks = stride.walk === null;
  const legs = legsAt(walker, turnDeg, sticks);
  const first = legs.find(({ crank, mirrored }) => crank === 0 && !mirrored)?.leg ?? null;
  // Where the crank sticks nothing walks: the body is held as high as its foot reaches down.
  const lows = stride.path.flatMap((p) => (p ? [-p[1]] : []));
  const place = placeAt(stride, turnDeg) ?? { way: 0, hip: lows.length > 0 ? Math.max(...lows) : HIP_CM };
  const turn = (turnDeg * Math.PI) / 180;
  const pin: Point = [walker.m * Math.cos(turn), walker.m * Math.sin(turn)];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.strider.view_walker")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground way={place.way} />
      <g transform={`translate(${cx},${(ground - place.hip * scale).toFixed(2)}) scale(${scale})`} fill="none">
        <path d={trail(stride.path)} stroke={hue(CRANK_HUES[0])} strokeWidth={1} strokeDasharray="2 1.6" />
        {[...legs].reverse().map(
          ({ crank, mirrored, leg }) =>
            leg &&
            !(crank === 0 && !mirrored) && (
              <g key={`${crank}${mirrored ? "m" : ""}`} transform={mirrored ? "scale(-1,1)" : undefined}>
                <Leg leg={leg} colour={hue(CRANK_HUES[crank])} faint down={-leg.foot[1] >= place.hip - NEAR} />
              </g>
            ),
        )}
        <path
          d={outline([
            [-walker.a, -walker.l],
            [0, 0],
            [walker.a, -walker.l],
            [-walker.a, -walker.l],
          ])}
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        {first && (
          <Leg leg={first} colour={hue(CRANK_HUES[0])} faint={false} down={-first.foot[1] >= place.hip - NEAR} />
        )}
        <circle r={walker.m} stroke="currentColor" strokeWidth={0.6} strokeDasharray="1.5 1.5" />
        <path d={outline([[0, 0], pin])} stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
        {[-1, 1].map((side) => (
          <circle key={side} cx={side * walker.a} cy={walker.l} r={1.8} className="fill-current" />
        ))}
        {part && first && <Chosen part={part} leg={first} />}
      </g>
      {!sticks && (
        <text x={10} y={24} fontSize={17} className="fill-current">
          {`${t("experiments.strider.play.way")} ${formatNumber(place.way, 0, locale)} cm`}
        </text>
      )}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 170, left: 30, right: 304, base: 138, top: 24 } as const;

/**
 * How high each foot is over the ground during one turn of the crank: a line a
 * leg in its crank's colour, the mirrored legs dashed; where a line lies on the
 * ground that foot carries. The upright line is the crank now. Where the crank
 * sticks there is no turn to draw, and the chart says so.
 */
export function HandoverChart({ walker, stride, turnDeg }: { walker: Walker; stride: Stride; turnDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const { walk } = stride;
  const steps = Array.from({ length: 121 }, (_, n) => (n * STEPS) / 120);
  const rows = walk
    ? steps.map((step) => feet(stride.path as Point[], walker.legs, step).map(([, y]) => y + walk.hip[step % STEPS]))
    : [];
  const highest = Math.max(1, ...rows.flat());
  const x = (deg: number) => left + (deg / 360) * (right - left);
  const y = (cm: number) => base - (cm / highest) * (base - top);
  const c = (key: string) => t(`experiments.strider.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.strider.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {rows[0]?.map((_, n) => (
        <polyline
          key={n}
          points={rows.map((row, k) => `${x((steps[k] * 360) / STEPS).toFixed(1)},${y(row[n]).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(CRANK_HUES[walker.legs > 1 ? Math.floor(n / 2) : n])}
          strokeWidth={n === 0 ? 2.4 : 1.5}
          strokeDasharray={n % 2 === 1 ? "5 3" : undefined}
        />
      ))}
      {walk ? (
        <line
          x1={x(((turnDeg % 360) + 360) % 360)}
          y1={top}
          x2={x(((turnDeg % 360) + 360) % 360)}
          y2={base}
          stroke="currentColor"
          strokeDasharray="2 2"
        />
      ) : (
        <text x={(left + right) / 2} y={(top + base) / 2} fontSize={11} textAnchor="middle" className="fill-current">
          {c("sticks")}
        </text>
      )}
      {[0, 90, 180, 270, 360].map((deg) => (
        <text key={deg} x={x(deg)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${deg}°`}
        </text>
      ))}
      <text x={right} y={base + 26} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_turn")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_height")}
      </text>
      {walk && (
        <text x={left - 4} y={top + 5} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(highest, 0, locale)}
        </text>
      )}
      <text x={left - 4} y={base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
    </svg>
  );
}

/** The trick's drawing: the crank's middle, where the path's left end and its lowest point lie, a centimetre. */
const TRICK = { width: 320, height: 150, crankX: 58, crankY: 74, pathX: 134, low: 104, scale: 2.4, every: 30 } as const;

/**
 * The same time on the crank and on the foot: a dot every 15° of the crank,
 * evenly round its circle; the foot's path with its dot for each, close together
 * and in a row on the ground (filled), far apart on the way back (open).
 */
export function PathView({ walker }: { walker: Walker }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { crankX, crankY, pathX, low, scale, every } = TRICK;
  const path = footPath(walker).filter((p) => p !== null);
  const left = Math.min(...path.map(([x]) => x));
  const lowest = Math.min(...path.map(([, y]) => y));
  const px = ([x, y]: Point): Point => [pathX + (x - left) * scale, low - (y - lowest) * scale];
  const dots = path.filter((_, k) => k % every === 0);
  const near = (p: Point) => p[1] <= lowest + NEAR;
  const colour = (on: boolean) => (on ? hue(CRANK_HUES[0]) : "var(--bg-surface-2)");
  const words = (key: string) => t(`experiments.strider.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.strider.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={crankX} cy={crankY} r={walker.m * scale} fill="none" stroke="currentColor" strokeWidth={1} />
      <polygon points={path.map((p) => px(p).join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth={1} />
      <line x1={pathX - 8} y1={low + 5} x2={TRICK.width - 8} y2={low + 5} stroke="currentColor" strokeWidth={2} />
      {dots.map((p, n) => {
        const turn = (n * every * 2 * Math.PI) / STEPS;
        const [x, y] = px(p);
        const mark = { r: 3, fill: colour(near(p)), stroke: hue(CRANK_HUES[0]), strokeWidth: 1.4 };
        return (
          <g key={n}>
            <circle
              cx={crankX + walker.m * scale * Math.cos(turn)}
              cy={crankY - walker.m * scale * Math.sin(turn)}
              {...mark}
            />
            <circle cx={x} cy={y} {...mark} />
          </g>
        );
      })}
      <text x={crankX} y={low + 28} fontSize={11} textAnchor="middle" className="fill-current">
        {words("crank")}
      </text>
      <text x={pathX + 34 * scale} y={low + 28} fontSize={11} textAnchor="middle" className="fill-current">
        {words("foot")}
      </text>
    </svg>
  );
}
