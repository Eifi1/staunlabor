/**
 * The drawings of the quicksand's page: `BeachView`, the figure in the sand with its weight and what
 * carries it, and `ForceView`, both forces over the depth. Every number drawn is the port's
 * (`simulate/quicksand.ts`).
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { buoyancyN, parts, PEOPLE, WATER, type QuicksandFigures, type Setup, type Who } from "./simulate/quicksand";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const SAND_HUE = 3;
const WEIGHT_HUE = 4;
const LIFT_HUE = 1;

/** The beach in its own units, 100 to a metre: the surface, the figure's middle, the depth's ruler. */
const BEACH = { width: 560, height: 404, ground: 214, cx: 290, ruler: 384, perM: 100 };
/** The two forces' arrows: where they stand, their top, and their length for a newton. */
const ARROWS = { weight: 34, lift: 134, top: 50, perN: 150 / 1900 };
/** Grains drawn for a volume full of grains, and a grain's width. */
const MOST_GRAINS = 620;
const GRAIN_WIDE = 6;
/** Below this a depth has no ruler and a push no arrow. */
const LEAST_DEPTH_M = 0.08;
const LEAST_PUSH = 0.02;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    q: (key: string) => t(`experiments.quicksand.${key}`),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The grains as one path of round dots, spread evenly by the plastic number's steps. */
const Grains = memo(function Grains({ solids, quick }: { solids: number; quick: boolean }) {
  const hue = useChartHue();
  const deep = BEACH.height - BEACH.ground;
  const dots = Array.from({ length: Math.round(MOST_GRAINS * solids) }, (_, k) => {
    const x = ((k * 0.7548776662) % 1) * BEACH.width;
    const y = BEACH.ground + GRAIN_WIDE / 2 + 1 + ((k * 0.569840291) % 1) * (deep - GRAIN_WIDE);
    return `M${x.toFixed(1)},${y.toFixed(1)}h0`;
  }).join("");
  return (
    <path
      d={dots}
      stroke={hue(SAND_HUE)}
      strokeWidth={GRAIN_WIDE}
      strokeLinecap="round"
      strokeOpacity={quick ? 0.55 : 1}
      fill="none"
    />
  );
});

/** The water's push from below: arrows along the foot of the picture, longer for a harder push. */
function Push({ gradient }: { gradient: number }) {
  const hue = useChartHue();
  if (gradient < LEAST_PUSH) return null;
  const foot = BEACH.height - 6;
  const long = 8 + 22 * gradient;
  return (
    <g stroke={hue(WATER_HUE)} fill={hue(WATER_HUE)} strokeWidth={3}>
      {[40, 110, 180, 400, 470, 530].map((x) => (
        <g key={x}>
          <line x1={x} y1={foot} x2={x} y2={foot - long} />
          <path d={`M${x - 5},${foot - long} L${x},${foot - long - 9} L${x + 5},${foot - long} Z`} strokeWidth={0} />
        </g>
      ))}
    </g>
  );
}

/** The figure from the front, its soles `soles` down the picture, built of the port's parts, and its load overhead. */
function Figure({ who, soles, loadKg }: { who: Who; soles: number; loadKg: number }) {
  const { cx, perM } = BEACH;
  // The heights of the ankles, knees, hips, navel, breastbone, neck and crown over the soles.
  const [ankle, , hip, navel, , neck, crown] = parts(who).reduce<number[]>(
    (tops, [length]) => [...tops, (tops.at(-1) ?? 0) + length * perM],
    [],
  );
  const at = (above: number) => soles - above;
  const box = loadKg > 0 ? 10 + 4.2 * Math.cbrt(loadKg) : 0;
  return (
    <g>
      <g className="fill-current" stroke="currentColor" opacity={0.85}>
        {[-1, 1].map((side) => (
          <g key={side} strokeLinecap="round">
            <line x1={cx + side * 9} y1={at(hip)} x2={cx + side * 9} y2={at(ankle + 5)} strokeWidth={13} />
            <line x1={cx + side * 9} y1={at(3)} x2={cx + side * 16} y2={at(3)} strokeWidth={6} />
            <line x1={cx + side * 16} y1={at(neck - 9)} x2={cx + side * 64} y2={at(neck - 15)} strokeWidth={8} />
          </g>
        ))}
        <rect x={cx - 18} y={at(neck - 3)} width={36} height={neck - hip + 6} rx={9} strokeWidth={0} />
        <line x1={cx} y1={at(neck - 4)} x2={cx} y2={at(neck + 6)} strokeWidth={8} />
        <ellipse cx={cx} cy={at((neck + crown + 5) / 2)} rx={8.5} ry={(crown - neck - 5) / 2} strokeWidth={0} />
      </g>
      <circle cx={cx} cy={at(navel)} r={2} fill="var(--bg-surface-2)" />
      {box > 0 && (
        <rect x={cx - box / 2} y={at(crown) - box} width={box} height={box} rx={3} className="fill-current" />
      )}
    </g>
  );
}

/** A force's arrow, down or up, with its name and size over it. */
function Force({
  x,
  name,
  newtons,
  down,
  hue,
}: {
  x: number;
  name: string;
  newtons: number;
  down: boolean;
  hue: string;
}) {
  const { n } = useWords();
  const long = newtons * ARROWS.perN;
  const [tail, tip] = down ? [ARROWS.top, ARROWS.top + long] : [ARROWS.top + long, ARROWS.top];
  const back = down ? -9 : 9;
  return (
    <g>
      <text x={x - 20} y={20} fontSize={13} className="fill-current">
        {name}
      </text>
      <text x={x - 20} y={37} fontSize={13} className="fill-current">
        {`${n(newtons, 0)} N`}
      </text>
      {long > 10 && (
        <>
          <line x1={x} y1={tail} x2={x} y2={tip + back} stroke={hue} strokeWidth={5} />
          <path d={`M${x - 8},${tip + back} L${x},${tip} L${x + 8},${tip + back} Z`} fill={hue} />
        </>
      )}
    </g>
  );
}

/** How deep the soles are, as a ruler beside the figure. */
function Ruler({ depth }: { depth: number }) {
  const { n } = useWords();
  if (depth < LEAST_DEPTH_M) return null;
  const { ground, ruler, perM } = BEACH;
  const foot = ground + depth * perM;
  const middle = Math.max(ground + 14, (ground + foot) / 2);
  return (
    <g>
      <path
        d={`M${ruler - 6},${ground}h12M${ruler},${ground}V${foot}M${ruler - 6},${foot}h12`}
        stroke="currentColor"
        strokeWidth={2}
        fill="none"
      />
      <rect x={ruler + 8} y={middle - 12} width={56} height={22} rx={4} fill="var(--bg-surface-2)" />
      <text x={ruler + 14} y={middle + 4} fontSize={14} fontWeight={600} className="fill-current">
        {`${n(depth, 2)} m`}
      </text>
    </g>
  );
}

/**
 * The beach cut open: the grains in the water and the push from below, the figure as deep as `depth`, its
 * weight on the left and beside it what carries it: the lift at this depth, or the ground while it is firm.
 */
export function BeachView({ setup, shown, depth }: { setup: Setup; shown: QuicksandFigures; depth: number }) {
  const { q, n } = useWords();
  const hue = useChartHue();
  const { width, height, ground, perM } = BEACH;
  const lift = shown.quick ? buoyancyN(setup.who, setup.body_kg_m3, shown.density, depth) : shown.weight_n;
  const right = width - 12;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={q("view_beach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={ground} width={width} height={height - ground} fill={hue(WATER_HUE)} fillOpacity={0.16} />
      <Figure who={setup.who} soles={ground + depth * perM} loadKg={setup.load_kg} />
      {/* A veil over what is under, so that the grains in front of the figure read as in front. */}
      <rect x={0} y={ground} width={width} height={height - ground} fill="var(--bg-surface-2)" fillOpacity={0.35} />
      <Grains solids={setup.solids} quick={shown.quick} />
      <Push gradient={setup.gradient} />
      <line x1={0} y1={ground} x2={width} y2={ground} stroke={hue(SAND_HUE)} strokeWidth={2} />
      <Ruler depth={depth} />
      <Force x={ARROWS.weight} name={q("scene.weight")} newtons={shown.weight_n} down hue={hue(WEIGHT_HUE)} />
      <Force
        x={ARROWS.lift}
        name={q(shown.quick ? "scene.lift" : "scene.ground")}
        newtons={lift}
        down={false}
        hue={hue(LIFT_HUE)}
      />
      <text x={right} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {q(`scene.${setup.solids === 0 ? "water" : shown.quick ? "quick" : shown.thin ? "thin" : "firm"}`)}
      </text>
      <text x={right} y={37} fontSize={13} textAnchor="end" className="fill-current">
        {`${n(shown.density, 0)} kg/m³`}
      </text>
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 320, height: 190, left: 34, right: 308, base: 152, top: 28 };
/** Steps along a curve. */
const STEPS = 120;

/**
 * What a body weighs and what carries it, over how deep its soles are: the lift in the mixture (solid) crosses
 * the weight near the navel, that in plain water (dashed) only at the crown.
 */
export function ForceView({ setup, shown }: { setup: Setup; shown: QuicksandFigures }) {
  const { q, n } = useWords();
  const hue = useChartHue();
  const tall = PEOPLE[setup.who].height_m;
  const lift = (liquid: number, depth: number) => buoyancyN(setup.who, setup.body_kg_m3, liquid, depth);
  const most = lift(shown.density, tall) * 1.05;
  const x = (depth: number) => CHART.left + (depth / tall) * (CHART.right - CHART.left);
  const y = (force: number) => CHART.base - (force / most) * (CHART.base - CHART.top);
  const curve = (liquid: number) =>
    Array.from({ length: STEPS + 1 }, (_, k) => (k * tall) / STEPS)
      .map((depth) => `${x(depth).toFixed(1)},${y(lift(liquid, depth)).toFixed(1)}`)
      .join(" ");
  const weight = y(shown.weight_n);
  const stop = x(shown.depth_m);
  const text = { fontSize: 9.5, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={q("view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} stroke="currentColor" fill="none" />
      <line x1={CHART.left} y1={weight} x2={CHART.right} y2={weight} stroke={hue(WEIGHT_HUE)} strokeWidth={2} />
      <polyline points={curve(WATER)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <polyline points={curve(shown.density)} fill="none" stroke={hue(LIFT_HUE)} strokeWidth={2.4} />
      <line x1={stop} y1={weight} x2={stop} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
      <circle cx={stop} cy={weight} r={4.5} fill={hue(LIFT_HUE)} />
      <text x={CHART.left + 5} y={weight - 5} {...text}>
        {`${q("scene.weight")} ${n(shown.weight_n, 0)} N`}
      </text>
      <text x={x(1.12)} y={CHART.top + 16} textAnchor="end" {...text}>
        {q("chart.sand")}
      </text>
      <text x={CHART.right} y={CHART.base - 22} textAnchor="end" {...text}>
        {q("chart.water")}
      </text>
      <text x={stop} y={CHART.base + 12} textAnchor="middle" {...text}>
        {`${n(shown.depth_m, 2)} m`}
      </text>
      <text x={CHART.left} y={CHART.base + 12} textAnchor="middle" {...text}>
        0
      </text>
      <text x={CHART.right} y={CHART.base + 12} textAnchor="end" {...text}>
        {`${n(tall, 2)} m`}
      </text>
      <text x={CHART.right} y={CHART.height - 8} textAnchor="end" {...text}>
        {q("chart.depth")}
      </text>
      <text x={4} y={13} {...text}>
        {q("chart.force")}
      </text>
    </svg>
  );
}
