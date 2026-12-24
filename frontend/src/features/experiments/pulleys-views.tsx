/**
 * The drawings of the pulley block's page: `SceneView`, `PullChart`, `TrickView`.
 *
 * The page (`pulleys-page.tsx`) holds the state and the play,
 * `pulleys-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/pulleys.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, G0, moves, pullsN, strandsN, type PulleysFigures, type Tackle } from "./simulate/pulleys";
import { STAGE, VIEW_FRAME } from "./stage";

const ROPE_HUE = 2;
const HAND_HUE = 4;
const LOAD_HUE = 0;
/** Words that stand on a line: a rim of the drawing's ground keeps the line out of them. */
const ON_LINE = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** The scene in its own units: the strands' middle, the axles above and below (the load on the
 *  floor), how far a metre lifts, the floor, the hand, the widest gap between strands and their room. */
const SCENE = { width: 400, height: 362, mid: 150, up: 52, low: 246, metre: 90, floor: 336 } as const;
const HAND = { x: 350, y: 226 } as const;
const GAP = { widest: 36, all: 264 } as const;

/** Where the rope runs: `x` of the hand's rope (0) and of every strand from right to left. */
interface Rope {
  parts: number;
  gap: number;
  r: number;
  low: number;
  x: (strand: number) => number;
}

function ropeOf(parts: number, height: number): Rope {
  const gap = Math.min(GAP.widest, GAP.all / parts);
  const right = SCENE.mid + ((parts + 1) / 2) * gap;
  return { parts, gap, r: gap / 2, low: SCENE.low - SCENE.metre * height, x: (strand) => right - strand * gap };
}

/** One sheave with a spoke that turns as the rope runs over it. */
function Sheave({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  const [dx, dy] = [(r - 3) * Math.cos(turn), (r - 3) * Math.sin(turn)];
  return (
    <g>
      <circle cx={x} cy={y} r={r - 1.5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      <line x1={x - dx} y1={y - dy} x2={x + dx} y2={y + dy} stroke="currentColor" strokeOpacity={0.6} />
      <circle cx={x} cy={y} r={2} className="fill-current" />
    </g>
  );
}

/** The two blocks: a sheave over every other pair of strands above, one under the pairs between below. */
function Blocks({ rope, height }: { rope: Rope; height: number }) {
  const { parts, gap, r, low, x } = rope;
  const above = Array.from({ length: Math.ceil(parts / 2) }, (_, k) => x(2 * k) - gap / 2);
  const below = Array.from({ length: Math.floor(parts / 2) }, (_, k) => x(2 * k + 1) - gap / 2);
  // The rope over a sheave: all that is drawn over the first, a strand's worth less over each next.
  const turn = (sheave: number) => (SCENE.metre * height * (parts - sheave)) / r;
  const beam = (from: number, to: number, y: number) => (
    <line x1={from - 4} y1={y} x2={to + 4} y2={y} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
  );
  const [roof, foot] = [SCENE.up - r - 6, low + r + 6];
  const middle = (above[0] + x(parts)) / 2;
  return (
    <g>
      <line x1={middle} y1={12} x2={middle} y2={roof} stroke="currentColor" strokeWidth={3} />
      {beam(x(parts), above[0], roof)}
      {above.map((at, k) => (
        <g key={at}>
          <line x1={at} y1={roof} x2={at} y2={SCENE.up} stroke="currentColor" strokeWidth={2} />
          <Sheave x={at} y={SCENE.up} r={r} turn={turn(2 * k)} />
        </g>
      ))}
      {beam(x(parts), x(1), foot)}
      {below.map((at, k) => (
        <g key={at}>
          <line x1={at} y1={foot} x2={at} y2={low} stroke="currentColor" strokeWidth={2} />
          <Sheave x={at} y={low} r={r} turn={-turn(2 * k + 1)} />
        </g>
      ))}
    </g>
  );
}

/** The rope: its strands as thick as they are taut, over and under the sheaves, each with its tension. */
function Strands({ rope, tensions }: { rope: Rope; tensions: number[] }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { parts, gap, r, low, x } = rope;
  const most = Math.max(...tensions);
  const thick = (strand: number) => 1.2 + (2.6 * tensions[strand]) / most;
  // In two rows where the figures would touch: many strands, or thousands of newtons in one of them.
  const rows = gap < 30 || tensions.slice(1).some((n) => n >= 999.5);
  const last = (strand: number, side: number) => strand === parts && parts % 2 === side;
  return (
    <g fill="none" stroke={hue(ROPE_HUE)}>
      <line x1={x(0)} y1={SCENE.up} x2={HAND.x} y2={HAND.y} strokeWidth={thick(0)} />
      {tensions.slice(1).map((_, k) => {
        const strand = k + 1;
        // From sheave to sheave, but the last ends on a block: an even one above, an odd one below.
        const top = last(strand, 0) ? SCENE.up - r - 6 : SCENE.up;
        const foot = last(strand, 1) ? low + r + 6 : low;
        return <line key={strand} x1={x(strand)} y1={top} x2={x(strand)} y2={foot} strokeWidth={thick(strand)} />;
      })}
      {Array.from({ length: parts }, (_, k) => {
        const above = k % 2 === 0;
        const y = above ? SCENE.up : low;
        const d = `M${x(k)},${y} A${r},${r} 0 0 ${above ? 0 : 1} ${x(k + 1)},${y}`;
        return <path key={k} d={d} strokeWidth={thick(k + 1)} />;
      })}
      {tensions.slice(1).map((n, k) => (
        <text
          key={k}
          x={x(k + 1)}
          y={(SCENE.up + low) / 2 + 4 + (rows ? (k % 2 === 0 ? -8 : 8) : 0)}
          textAnchor="middle"
          fontSize={13}
          {...ON_LINE}
          className="fill-current"
        >
          {formatNumber(n, 0, locale)}
        </text>
      ))}
    </g>
  );
}

/** The hand at the rope's end, its pull as an arrow, and the rope it has drawn: a loop on the floor for every metre. */
function HandAndRope({ tackle, metres }: { tackle: Tackle; metres: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y } = HAND;
  const loops = Math.floor(metres + 1e-9);
  return (
    <g>
      <rect x={x - 8} y={y - 6} width={16} height={13} rx={5} fill={hue(HAND_HUE)} />
      <path d={`M${x},${y + 7} v12 m-5,-6 l5,7 l5,-7`} fill="none" stroke={hue(HAND_HUE)} strokeWidth={2.5} />
      <text x={x} y={y + 36} textAnchor="middle" fontSize={13} className="fill-current">
        {t("experiments.pulleys.play.hand_word")}
      </text>
      <text x={x} y={y + 52} textAnchor="middle" fontSize={13} fontWeight={700} className="fill-current">
        {`${formatNumber(tackle.hand_n, 0, locale)} N`}
      </text>
      {Array.from({ length: loops }, (_, k) => (
        <ellipse
          key={k}
          cx={x}
          cy={SCENE.floor - 4 - 4 * k}
          rx={26}
          ry={4}
          fill="none"
          stroke={hue(ROPE_HUE)}
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

/** The load under the lower block, wider the heavier, its mass written in it. */
function Load({ rope, load }: { rope: Rope; load: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const wide = 56 + 78 * Math.sqrt(load / 500);
  const top = rope.low + rope.r + 18;
  const high = SCENE.floor - (SCENE.low + rope.r + 18);
  return (
    <g>
      <line x1={SCENE.mid} y1={rope.low + rope.r + 6} x2={SCENE.mid} y2={top} stroke="currentColor" strokeWidth={3} />
      <rect
        x={SCENE.mid - wide / 2}
        y={top}
        width={wide}
        height={high}
        rx={4}
        fill={hue(LOAD_HUE)}
        fillOpacity={0.14}
        stroke={hue(LOAD_HUE)}
        strokeWidth={2}
      />
      <text
        x={SCENE.mid}
        y={top + high / 2 + 5}
        textAnchor="middle"
        fontSize={15}
        fontWeight={700}
        className="fill-current"
      >
        {`${formatNumber(load, 0, locale)} kg`}
      </text>
    </g>
  );
}

/**
 * The tackle under the ceiling, its sheaves side by side: the tension in every
 * strand while the load rises (or, where the hand pulls too little to hold it,
 * while it sinks), what the hand would need, the load on its way up and the
 * rope that has run through the hand.
 */
export function SceneView({ tackle, height }: { tackle: Tackle; height: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rope = ropeOf(tackle.parts, height);
  const tensions = strandsN(tackle, moves(tackle) < 0 && height > 0);
  const metres = tackle.parts * height;
  const said = (key: string, m: number) =>
    t(`experiments.pulleys.play.${key}`, { m: formatNumber(m, 2, locale) }) as string;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pulleys.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={10} x2={SCENE.width - 10} y2={10} stroke="currentColor" strokeWidth={6} />
      <line x1={10} y1={SCENE.floor} x2={SCENE.width - 10} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      <Blocks rope={rope} height={height} />
      <Load rope={rope} load={tackle.load_kg} />
      <Strands rope={rope} tensions={tensions} />
      <HandAndRope tackle={tackle} metres={metres} />
      <text x={SCENE.width - 8} y={34} textAnchor="end" fontSize={13} className="fill-current">
        {t("experiments.pulleys.play.rope_word")}
      </text>
      <text x={SCENE.width - 8} y={51} textAnchor="end" fontSize={13} fontWeight={700} className="fill-current">
        {`${formatNumber(tensions[0], 0, locale)} N`}
      </text>
      <text x={10} y={SCENE.height - 8} fontSize={13} className="fill-current">
        {said("lifted", height)}
      </text>
      <text x={SCENE.width - 8} y={SCENE.height - 8} textAnchor="end" fontSize={13} className="fill-current">
        {said("drawn", metres)}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units, and the most strands it shows. */
const CHART = { width: 320, height: 190, left: 38, right: 308, base: 156, top: 24, most: 20 } as const;

/** The pull that lifts the load on 1 to 20 strands: dots with friction and the blocks' weight, a line
 *  for the load's plain n-th part, the hand's pull across, and a ring round the strands chosen. */
export function PullChart({ tackle }: { tackle: Tackle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const pulls = pullsN(tackle, CHART.most);
  const top = 1.06 * Math.max(pulls[0], tackle.hand_n);
  const x = (n: number) => CHART.left + ((n - 0.5) / CHART.most) * (CHART.right - CHART.left);
  const y = (f: number) => CHART.base - (f / top) * (CHART.base - CHART.top);
  const ideal = pulls.map((_, k) => `${x(k + 1).toFixed(1)},${y((tackle.load_kg * G0) / (k + 1)).toFixed(1)}`);
  const hand = y(tackle.hand_n);
  // The hand's label stands over the line's right end: above the last dots where it would lie on them.
  const last = pulls.slice(15).map(y);
  const onDots = last.some((dot) => dot > hand - 19 && dot < hand);
  const label = onDots ? Math.min(...last) - 7 : hand - 5;
  const word = (key: string) => t(`experiments.pulleys.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pulleys.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={ideal.join(" ")} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <line x1={CHART.left} y1={hand} x2={CHART.right} y2={hand} stroke={hue(HAND_HUE)} strokeWidth={2} />
      {pulls.map((pull, k) => (
        <circle key={k} cx={x(k + 1)} cy={y(pull)} r={3.2} fill={hue(ROPE_HUE)} />
      ))}
      <circle
        cx={x(tackle.parts)}
        cy={y(pulls[tackle.parts - 1])}
        r={6.5}
        fill="none"
        stroke={hue(ROPE_HUE)}
        strokeWidth={2}
      />
      <text x={CHART.right} y={label} fontSize={11} textAnchor="end" {...ON_LINE} className="fill-current">
        {`${word("hand_line")} ${formatNumber(tackle.hand_n, 0, locale)} N`}
      </text>
      {[1, 5, 10, 15, 20].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 13} fontSize={11} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      <text x={CHART.left - 4} y={y(pulls[0]) + 4} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(pulls[0], 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base + 3} fontSize={11} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 5} fontSize={11} textAnchor="end" className="fill-current">
        {word("axis_parts")}
      </text>
      <text x={6} y={13} fontSize={11} className="fill-current">
        {word("axis_force")}
      </text>
    </svg>
  );
}

/** The trick's drawing: where the two areas stand, a metre's width and the height of the whole load. */
const TRICK = { width: 320, height: 186, base: 140, one: 24, two: 96, metre: 34, high: 112 } as const;

/** Force times way as an area: the whole load over one metre, and beside it the hand's smaller pull
 *  over as many metres as there are strands, the same area plus what friction and the block cost. */
export function TrickView({ tackle }: { tackle: Tackle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f: PulleysFigures = figures(tackle);
  const { base, one, two, metre } = TRICK;
  const tall = (n: number) => (n / f.load_n) * TRICK.high;
  const wide = metre * tackle.parts;
  const newton = (n: number) => `${formatNumber(n, 0, locale)} N`;
  const area = { fillOpacity: 0.35, strokeWidth: 1.5 };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.pulleys.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={one}
        y={base - tall(f.load_n)}
        width={metre}
        height={tall(f.load_n)}
        fill={hue(LOAD_HUE)}
        stroke={hue(LOAD_HUE)}
        {...area}
      />
      <rect
        x={two}
        y={base - tall(f.ideal_n)}
        width={wide}
        height={tall(f.ideal_n)}
        fill={hue(LOAD_HUE)}
        stroke={hue(LOAD_HUE)}
        {...area}
      />
      <rect
        x={two}
        y={base - tall(f.pull_n)}
        width={wide}
        height={tall(f.pull_n - f.ideal_n)}
        fill={hue(HAND_HUE)}
        stroke={hue(HAND_HUE)}
        {...area}
      />
      <text
        x={one + metre / 2}
        y={base - tall(f.load_n) - 6}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {newton(f.load_n)}
      </text>
      <text x={two + wide / 2} y={base - tall(f.pull_n) - 6} fontSize={12} textAnchor="middle" className="fill-current">
        {`${newton(f.ideal_n)} + ${newton(f.pull_n - f.ideal_n)}`}
      </text>
      <text x={one + metre / 2} y={base + 15} fontSize={12} textAnchor="middle" className="fill-current">
        1 m
      </text>
      <text x={two + wide / 2} y={base + 15} fontSize={12} textAnchor="middle" className="fill-current">
        {`${tackle.parts} m`}
      </text>
      <text x={6} y={base + 34} fontSize={12} className="fill-current">
        {t("experiments.pulleys.trick.direct")}
      </text>
      <text x={two + wide / 2} y={base + 34} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.pulleys.trick.tackle")}
      </text>
    </svg>
  );
}
