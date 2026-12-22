/**
 * The drawings of chance in heredity: `ShelfView` (Buri's 107 bottles, each
 * filled as high as the variant's share), `FliesView` (bottle 1 close up, every
 * fly with the eyes its two copies give it), `PathsView` (the share in every
 * bottle over the generations and, at its right, how many bottles stand where),
 * `BothView` (the bottles that still hold both kinds against the model's mean
 * and Buri's counts) and `TrickView` (the mean share, which stays, and the
 * mixedness, which goes).
 *
 * Apart from `drift-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `drift-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/drift.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOTTLES,
  BURI_ANIMALS,
  BURI_LOST,
  BURI_MIXED,
  BURI_SHARE,
  BURI_TAKEN,
  copiesOf,
  flies,
  outlook,
  startOf,
  tally,
  type Outlook,
  type Population,
  type Run,
} from "./simulate/drift";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the variant and where it took over, where it was lost. */
const VARIANT_HUE = 4;
const LOST_HUE = 2;

const last = (run: Run) => run.history[run.history.length - 1];

/** The shelf in its own units: 18 bottles in a row, six rows. */
const SHELF = { width: 360, height: 250, columns: 18, left: 8, top: 48, across: 19.2, down: 33 };
/** A bottle: its body and how high it can be filled. */
const BOTTLE = { width: 14, height: 21, neck: 6, inside: 19 };

/** One bottle: filled as high as the variant's share; lost it stands empty and faint, taken over full. */
function Bottle({ at, share, marked }: { at: number; share: number; marked: boolean }) {
  const hue = useChartHue();
  const x = SHELF.left + (at % SHELF.columns) * SHELF.across;
  const y = SHELF.top + Math.floor(at / SHELF.columns) * SHELF.down;
  const { width, height, neck, inside } = BOTTLE;
  const full = inside * share;
  const stroke = share === 1 ? hue(VARIANT_HUE) : "currentColor";
  return (
    <g strokeOpacity={share === 0 ? 0.45 : 1}>
      {share > 0 && (
        <rect x={x + 1} y={y + neck + 1 + inside - full} width={width - 2} height={full} fill={hue(VARIANT_HUE)} />
      )}
      <path
        d={`M${x + 4},${y} V${y + neck - 2} Q${x},${y + neck - 1} ${x},${y + neck + 3} V${y + neck + height} H${x + width} V${y + neck + 3} Q${x + width},${y + neck - 1} ${x + width - 4},${y + neck - 2} V${y}`}
        fill="none"
        stroke={stroke}
        strokeWidth={marked ? 2.2 : 1}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The shelf: 107 bottles, the generation and the count over them; bottle 1 drawn bold. */
export function ShelfView({ p, run }: { p: Population; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o: Record<string, string>) => t(`experiments.drift.shelf.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const counts = last(run);
  const now = tally(p, counts);
  const m = copiesOf(p);
  return (
    <svg
      viewBox={`0 0 ${SHELF.width} ${SHELF.height}`}
      role="img"
      aria-label={t("experiments.drift.view_shelf")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SHELF.left} y={18} fontSize={13} fontWeight={600} className="fill-current">
        {v("generation", { g: n(run.history.length - 1) })}
      </text>
      <text x={SHELF.left} y={37} fontSize={12} fill={hue(LOST_HUE)}>
        {v("lost", { n: n(now.lost) })}
      </text>
      <text x={SHELF.width / 2} y={37} fontSize={12} textAnchor="middle" className="fill-current">
        {v("both", { n: n(now.both) })}
      </text>
      <text x={SHELF.width - SHELF.left} y={37} fontSize={12} textAnchor="end" fill={hue(VARIANT_HUE)}>
        {v("taken", { n: n(now.taken) })}
      </text>
      {counts.map((k, at) => (
        <Bottle key={at} at={at} share={k / m} marked={at === 0} />
      ))}
    </svg>
  );
}

const FLIES = { width: 360, height: 128, left: 6, top: 22 };

/** The largest square a fly may take so that all fit in rows, up to 60. */
function cellFor(count: number): number {
  const [wide, high] = [FLIES.width - 2 * FLIES.left, FLIES.height - FLIES.top - 4];
  let cell = 60;
  while (Math.floor(wide / cell) * Math.floor(high / cell) < count) cell -= 0.5;
  return cell;
}

/** A fly from above in a square of 20: its eyes say how many copies it carries. */
function Fly({ x, y, scale, carries }: { x: number; y: number; scale: number; carries: number }) {
  const hue = useChartHue();
  const eye = { fill: carries === 0 ? "white" : hue(VARIANT_HUE), fillOpacity: carries === 1 ? 0.4 : 1 };
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(scale / 20).toFixed(3)})`}>
      <ellipse cx={10} cy={13.5} rx={2.6} ry={4.6} fill="currentColor" fillOpacity={0.55} />
      <ellipse cx={6.6} cy={14} rx={2} ry={5} transform="rotate(24 6.6 14)" fill="currentColor" fillOpacity={0.22} />
      <ellipse cx={13.4} cy={14} rx={2} ry={5} transform="rotate(-24 13.4 14)" fill="currentColor" fillOpacity={0.22} />
      {[6.8, 13.2].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={5.6} r={3.4} fill="white" />
          <circle cx={cx} cy={5.6} r={3.4} {...eye} stroke="currentColor" strokeWidth={0.8} />
        </g>
      ))}
    </g>
  );
}

/** Bottle 1 close up: its flies of this generation, two copies of the gene in each. */
export function FliesView({ p, run }: { p: Population; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const inside = flies(p, run, 0);
  const cell = cellFor(inside.length);
  const columns = Math.min(inside.length, Math.floor((FLIES.width - 2 * FLIES.left) / cell));
  const left = (FLIES.width - columns * cell) / 2;
  return (
    <svg
      viewBox={`0 0 ${FLIES.width} ${FLIES.height}`}
      role="img"
      aria-label={t("experiments.drift.view_flies")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={12} className="fill-current">
        {t("experiments.drift.flies.copies", {
          k: formatNumber(last(run)[0], 0, locale),
          m: formatNumber(copiesOf(p), 0, locale),
        })}
      </text>
      {inside.map((carries, i) => (
        <Fly
          key={i}
          x={left + (i % columns) * cell}
          y={FLIES.top + Math.floor(i / columns) * cell}
          scale={cell}
          carries={carries}
        />
      ))}
    </svg>
  );
}

interface Box {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  foot: number;
}

/** A chart's two axes: five steps of generations, the given steps upwards, and their words. */
function Axes({
  box,
  span,
  ys,
  yOf,
  xWord,
  yWord,
}: {
  box: Box;
  span: number;
  ys: readonly number[];
  yOf: (v: number) => number;
  xWord: string;
  yWord: string;
}) {
  const locale = useLocale();
  return (
    <g>
      <line x1={box.left} y1={box.foot} x2={box.right} y2={box.foot} stroke="currentColor" />
      <line x1={box.left} y1={box.top} x2={box.left} y2={box.foot} stroke="currentColor" />
      {ys.map((v) => (
        <text key={v} x={box.left - 4} y={yOf(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <text
          key={i}
          x={box.left + (i / 5) * (box.right - box.left)}
          y={box.foot + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber((i * span) / 5, 0, locale)}
        </text>
      ))}
      <text x={box.right} y={box.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {xWord}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {yWord}
      </text>
    </g>
  );
}

const PATHS = { width: 400, height: 240, left: 32, right: 306, top: 24, foot: 206 };
/** The bars beside the paths: from here on, the longest this long. */
const BARS = { left: 314, longest: 60 };

/** How many bottles stand at each share: the ends for themselves, the rest in at most some thirty steps. */
function heights(m: number, counts: readonly number[]): { from: number; to: number; n: number }[] {
  const step = Math.max(1, Math.round(m / 32));
  const groups = [{ from: 0, to: 0, n: 0 }];
  for (let from = 1; from < m; from += step) groups.push({ from, to: Math.min(m - 1, from + step - 1), n: 0 });
  groups.push({ from: m, to: m, n: 0 });
  for (const k of counts) groups[k === 0 ? 0 : k === m ? groups.length - 1 : 1 + Math.floor((k - 1) / step)].n++;
  return groups;
}

/** One bottle's way: over every `stride`-th generation, up to where it is decided. */
function wayOf(run: Run, bottle: number, m: number, stride: number): [number, number][] {
  const points: [number, number][] = [];
  const end = run.history.length - 1;
  for (let g = 0; g <= end; g++) {
    const k = run.history[g][bottle];
    const over = k === 0 || k === m;
    if (g % stride === 0 || g === end || over) points.push([g, k]);
    if (over) break;
  }
  return points;
}

/**
 * The variant's share in every bottle, a line each, until it is lost or has taken
 * over; bottle 1 drawn bold. At the right the bottles of this generation, a bar
 * for as many as stand at that height.
 */
export function PathsView({ p, run, span }: { p: Population; run: Run; span: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const m = copiesOf(p);
  const xOf = (g: number) => PATHS.left + (g / span) * (PATHS.right - PATHS.left);
  const yOf = (share: number) => PATHS.foot - share * (PATHS.foot - PATHS.top);
  const counts = last(run);
  const colour = (k: number) => (k === 0 ? hue(LOST_HUE) : k === m ? hue(VARIANT_HUE) : "currentColor");
  const ways = useMemo(() => {
    const stride = Math.ceil(span / 200);
    return counts.map((_, bottle) => wayOf(run, bottle, m, stride));
  }, [counts, run, m, span]);
  const line = (way: [number, number][]) =>
    way.map(([g, k]) => `${xOf(g).toFixed(1)},${yOf(k / m).toFixed(1)}`).join(" ");
  const bars = heights(m, counts);
  const most = Math.max(...bars.map((b) => b.n));
  const thick = Math.max(1.6, ((PATHS.foot - PATHS.top) / bars.length) * 0.75);
  return (
    <svg
      viewBox={`0 0 ${PATHS.width} ${PATHS.height}`}
      role="img"
      aria-label={t("experiments.drift.view_paths")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={PATHS}
        span={span}
        ys={[0, 25, 50, 75, 100]}
        yOf={(v) => yOf(v / 100)}
        xWord={t("experiments.drift.paths.axis_generation")}
        yWord={t("experiments.drift.paths.axis_share")}
      />
      {ways.map((way, bottle) => (
        <polyline
          key={bottle}
          points={line(way)}
          fill="none"
          stroke={colour(counts[bottle])}
          strokeOpacity={0.45}
          strokeWidth={0.9}
        />
      ))}
      <polyline
        points={line(ways[0])}
        fill="none"
        stroke={colour(counts[0])}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      {bars.map((b) => {
        const wide = (b.n / most) * BARS.longest;
        const y = yOf((b.from + b.to) / 2 / m);
        const end = b.from === 0 || b.from === m;
        return (
          <g key={b.from}>
            <rect x={BARS.left} y={y - thick / 2} width={wide} height={thick} fill={colour(b.from)} fillOpacity={0.8} />
            {end && (
              <text x={BARS.left + wide + 3} y={y + 3} fontSize={9} fill={colour(b.from)}>
                {formatNumber(b.n, 0, locale)}
              </text>
            )}
          </g>
        );
      })}
      <text x={PATHS.width - 4} y={11} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.drift.paths.bottles")}
      </text>
    </svg>
  );
}

const SMALL = { width: 360, height: 210, left: 32, right: 348, top: 24, foot: 176 };

const pointsOf = (values: readonly number[], xOf: (g: number) => number, yOf: (v: number) => number, stride = 1) =>
  values
    .map((v, g) => [g, v])
    .filter(([g]) => g % stride === 0 || g === values.length - 1)
    .map(([g, v]) => `${xOf(g).toFixed(1)},${yOf(v).toFixed(1)}`)
    .join(" ");

/**
 * How many of the 107 bottles still hold both kinds: the run's as a line, the
 * mean the model expects dashed, and Buri's nineteen counts as dots where the
 * bottles begin as his did, at one half.
 */
export function BothView({ p, run, span, model }: { p: Population; run: Run; span: number; model: Outlook }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const xOf = (g: number) => SMALL.left + (g / span) * (SMALL.right - SMALL.left);
  const yOf = (n: number) => SMALL.foot - (n / BOTTLES) * (SMALL.foot - SMALL.top);
  const stride = Math.ceil(span / 200);
  const seen = run.history.map((counts) => tally(p, counts).both);
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={t("experiments.drift.view_both")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={SMALL}
        span={span}
        ys={[0, 25, 50, 75, 107]}
        yOf={yOf}
        xWord={t("experiments.drift.paths.axis_generation")}
        yWord={t("experiments.drift.both.axis_bottles")}
      />
      <polyline
        points={pointsOf(
          model.both.map((share) => BOTTLES * share),
          xOf,
          yOf,
          stride,
        )}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <polyline points={pointsOf(seen, xOf, yOf, stride)} fill="none" stroke={hue(VARIANT_HUE)} strokeWidth={2.4} />
      {2 * startOf(p) === copiesOf(p) &&
        BURI_LOST.map((lost, g) => (
          <circle key={g} cx={xOf(g)} cy={yOf(BOTTLES - lost - BURI_TAKEN[g])} r={2.8} className="fill-current" />
        ))}
    </svg>
  );
}

/** The trick's three sizes of bottle, each with its line. */
const SIZES = [
  { animals: 9, dash: undefined },
  { animals: BURI_ANIMALS, dash: "6 4" },
  { animals: 100, dash: "2 3" },
] as const;

/**
 * The trick: over twenty generations the mean share stays at one half, while the
 * mixedness, the chance that two copies of a bottle differ, falls, the faster the
 * fewer the flies; Buri's bottles as dots on both.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = 20;
  const xOf = (g: number) => SMALL.left + (g / span) * (SMALL.right - SMALL.left);
  const yOf = (share: number) => SMALL.foot - (share / 0.6) * (SMALL.foot - SMALL.top);
  // The lowest line's label says what the three are and stands in the free corner
  // under it; the others only name their flies, or they would lie on a line.
  const labels: Record<number, { x: number; y: number; textAnchor?: "end" }> = {
    9: { x: xOf(0.6), y: yOf(0.17) },
    16: { x: xOf(span), y: yOf(0.31), textAnchor: "end" },
    100: { x: xOf(span), y: yOf(0.405), textAnchor: "end" },
  };
  const lines = useMemo(
    () => SIZES.map(({ animals, dash }) => ({ animals, dash, mixed: outlook({ animals, share: 0.5 }, 20).mixed })),
    [],
  );
  const w = (key: string, o?: Record<string, string>) => t(`experiments.drift.trick.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SMALL.width} ${SMALL.height}`}
      role="img"
      aria-label={t("experiments.drift.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        box={SMALL}
        span={span}
        ys={[0, 10, 20, 30, 40, 50, 60]}
        yOf={(v) => yOf(v / 100)}
        xWord={t("experiments.drift.paths.axis_generation")}
        yWord={w("axis")}
      />
      <line x1={xOf(0)} y1={yOf(0.5)} x2={xOf(span)} y2={yOf(0.5)} stroke={hue(VARIANT_HUE)} strokeWidth={2.2} />
      <text x={xOf(span)} y={yOf(0.5) - 9} fontSize={9} textAnchor="end" fill={hue(VARIANT_HUE)}>
        {w("mean")}
      </text>
      {lines.map(({ animals, dash, mixed }) => (
        <g key={animals}>
          <polyline
            points={pointsOf(mixed, xOf, yOf)}
            fill="none"
            stroke={hue(LOST_HUE)}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text {...labels[animals]} fontSize={9} fill={hue(LOST_HUE)}>
            {w(animals === 9 ? "size" : "flies", { n: formatNumber(animals, 0, locale) })}
          </text>
        </g>
      ))}
      {BURI_SHARE.map((share, g) => (
        <circle key={g} cx={xOf(g)} cy={yOf(share)} r={2.4} fill={hue(VARIANT_HUE)} stroke="currentColor" />
      ))}
      {BURI_MIXED.map((mixed, g) => (
        <circle key={g} cx={xOf(g)} cy={yOf(mixed)} r={2.4} className="fill-current" />
      ))}
    </svg>
  );
}
