/**
 * The drawings of the one that is left: `TrayView` (the 87 dishes, grey with
 * sensitive bacteria until the drug comes, the resistant ones in colour),
 * `GrowthView` (a culture's growth and the families of its mutations, over the
 * doublings), `CountView` (the dishes by their number of survivors, beside the
 * model's and experiment 23's) and `TrickView` (one mutation early, one late).
 *
 * Apart from `resistance-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `resistance-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/resistance.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BINS,
  CULTURES,
  doublingsOf,
  family,
  LD_BINS,
  START_CELLS,
  type Culture,
  type Mutation,
  type Tray,
} from "./simulate/resistance";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the resistant, and the model. */
const RESISTANT_HUE = 4;
const MODEL_HUE = 2;
/** How many doublings' time the drug takes to clear the dishes in the drawings. */
export const KILL = 2;

/** The tray in its own units: 15 dishes in a row, six rows. */
const TRAY = { width: 360, height: 186, columns: 15, left: 4, top: 36, cell: 23.5, r: 10.6 };
/** Up to so many survivors are drawn one by one; more fill a disc that grows with their logarithm. */
const DOTS = 12;

/** Places for the dots in a disc of radius 1, by the golden angle. */
const PLACES = Array.from({ length: DOTS }, (_, k) => {
  const r = 0.78 * Math.sqrt((k + 0.3) / DOTS);
  const a = k * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});

/** One dish: the sensitive as a grey film, `resistant` cells as dots or a disc. */
function Dish({ at, film, resistant }: { at: number; film: number; resistant: number }) {
  const hue = useChartHue();
  const { r } = TRAY;
  const cx = TRAY.left + ((at % TRAY.columns) + 0.5) * TRAY.cell;
  const cy = TRAY.top + (Math.floor(at / TRAY.columns) + 0.5) * TRAY.cell;
  const disc = r * Math.min(0.94, 0.45 + 0.25 * Math.log10(Math.max(1, resistant / DOTS)));
  return (
    <g transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`}>
      <circle r={r} fill="currentColor" fillOpacity={0.4 * film} stroke="currentColor" strokeWidth={0.9} />
      {resistant > DOTS ? (
        <circle r={disc} fill={hue(RESISTANT_HUE)} />
      ) : (
        PLACES.slice(0, resistant).map(([x, y], k) => (
          <circle key={k} cx={x * r} cy={y * r} r={1.7} fill={hue(RESISTANT_HUE)} />
        ))
      )}
    </g>
  );
}

/** All dishes at `clock` doublings: growing, then cleared by the drug within `KILL` doublings' time. */
export function TrayView({ c, clock, counts }: { c: Culture; clock: number; counts: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const end = doublingsOf(c);
  const given = clock >= end;
  const film = given ? Math.max(0, 1 - (clock - end) / KILL) : clock / end;
  const v = (key: string, o?: Record<string, string>) => t(`experiments.resistance.tray.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRAY.width} ${TRAY.height}`}
      role="img"
      aria-label={t("experiments.resistance.view_tray")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={TRAY.left + 4} y={22} fontSize={13} fontWeight={600} className="fill-current">
        {given ? v("given") : v("growing", { g: n(Math.floor(clock)) })}
      </text>
      <text x={TRAY.width - TRAY.left - 4} y={22} fontSize={12} textAnchor="end" className="fill-current">
        {v("with", { n: n(counts.filter((k) => k > 0).length), all: n(CULTURES) })}
      </text>
      {counts.map((k, at) => (
        <Dish key={at} at={at} film={film} resistant={k} />
      ))}
    </svg>
  );
}

/** The growth's chart in its own units, and how many families it draws at most. */
const GROWTH = { width: 340, height: 190, left: 40, right: 332, top: 22, base: 156, families: 150 };

/** A mutation, and whether it fell in the dish with the most survivors. */
interface Drawn {
  mutation: Mutation;
  richest: boolean;
}

/** The tray's earliest mutations, those of the dish with the most survivors marked. */
function earliest(tray: Tray, counts: readonly number[]): Drawn[] {
  const richest = counts.indexOf(Math.max(...counts));
  return tray
    .flatMap((culture, i) => culture.map((mutation) => ({ mutation, richest: i === richest })))
    .sort((a, b) => a.mutation.born - b.mutation.born)
    .slice(0, GROWTH.families);
}

/** A family's counts from its birth to `until`, twice a doubling. */
function path(m: Mutation, until: number, x: (g: number) => number, y: (k: number) => number): string {
  const points = [];
  for (let g = m.born; g < until; g += 0.5) points.push(g);
  return [...points, until].map((g) => `${x(g).toFixed(1)},${y(family(m, g)).toFixed(1)}`).join(" ");
}

/** The sensitive bacteria: up a straight line, for they double; the drug clears them. */
function Sensitive({
  c,
  clock,
  x,
  y,
}: {
  c: Culture;
  clock: number;
  x: (g: number) => number;
  y: (k: number) => number;
}) {
  const end = doublingsOf(c);
  const now = Math.min(clock, end);
  const top = START_CELLS * 2 ** now;
  const fall = Math.min(1, Math.max(0, clock - end) / KILL);
  return (
    <>
      <line x1={x(0)} y1={y(START_CELLS)} x2={x(now)} y2={y(top)} stroke="currentColor" strokeWidth={2.4} />
      {fall > 0 && (
        <line
          x1={x(end)}
          y1={y(top)}
          x2={x(end + KILL * fall)}
          y2={y(top ** (1 - fall))}
          stroke="currentColor"
          strokeWidth={2.4}
        />
      )}
    </>
  );
}

/** Bacteria over the doublings, each tenfold a step: a dish's sensitive ones, and every family of resistant ones. */
export function GrowthView({
  c,
  tray,
  counts,
  clock,
  before,
}: {
  c: Culture;
  tray: Tray;
  counts: readonly number[];
  clock: number;
  before: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.resistance.growth.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const end = doublingsOf(c);
  const decades = Math.ceil(Math.log10(c.cells));
  const x = (g: number) => GROWTH.left + (g / (end + KILL)) * (GROWTH.right - GROWTH.left);
  const y = (k: number) => GROWTH.base - (Math.log10(Math.max(1, k)) / decades) * (GROWTH.base - GROWTH.top);
  const now = Math.min(clock, end);
  const families = useMemo(() => earliest(tray, counts), [tray, counts]);
  const ticks = [0, 5, 10, 15, 20].filter((g) => g <= end);
  const marks = Array.from({ length: Math.floor(decades / 3) }, (_, i) => 3 * (i + 1));
  return (
    <svg
      viewBox={`0 0 ${GROWTH.width} ${GROWTH.height}`}
      role="img"
      aria-label={t("experiments.resistance.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={13} fontSize={10} className="fill-current">
        {v("axis_cells")}
      </text>
      {marks.map((d) => (
        <g key={d}>
          <line
            x1={GROWTH.left}
            y1={y(10 ** d)}
            x2={GROWTH.right}
            y2={y(10 ** d)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={GROWTH.left - 4} y={y(10 ** d) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`10${{ 3: "³", 6: "⁶", 9: "⁹" }[d]}`}
          </text>
        </g>
      ))}
      <text x={GROWTH.left - 4} y={GROWTH.base + 3} fontSize={9} textAnchor="end" className="fill-current">
        1
      </text>
      <line x1={GROWTH.left} y1={GROWTH.base} x2={GROWTH.right} y2={GROWTH.base} stroke="currentColor" />
      <line x1={GROWTH.left} y1={GROWTH.top} x2={GROWTH.left} y2={GROWTH.base} stroke="currentColor" />
      <line x1={x(end)} y1={GROWTH.top} x2={x(end)} y2={GROWTH.base} stroke="currentColor" strokeDasharray="3 3" />
      <text x={x(end) - 4} y={GROWTH.top - 9} fontSize={9} textAnchor="middle" className="fill-current">
        {v("drug")}
      </text>
      {before &&
        families
          .filter(({ mutation }) => mutation.born <= now)
          .map(({ mutation, richest }) => (
            <polyline
              key={`${mutation.born}-${mutation.luck}`}
              points={path(mutation, now, x, y)}
              fill="none"
              stroke={hue(RESISTANT_HUE)}
              strokeOpacity={richest ? 1 : 0.35}
              strokeWidth={richest ? 2.2 : 1}
            />
          ))}
      {!before && clock >= end && Math.max(...counts) > 0 && (
        <circle cx={x(end)} cy={GROWTH.base} r={4} fill={hue(RESISTANT_HUE)} />
      )}
      <Sensitive c={c} clock={clock} x={x} y={y} />
      {ticks.map((g) => (
        <text key={g} x={x(g)} y={GROWTH.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {n(g)}
        </text>
      ))}
      <text x={GROWTH.right} y={GROWTH.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {v("axis_doublings")}
      </text>
    </svg>
  );
}

/** The count's chart in its own units. */
const COUNT = { width: 340, height: 196, left: 28, right: 334, top: 24, base: 156 };

/** The bins' names: 0, 1, 2, 3–5 … and the last one open. */
const BIN_NAMES = BINS.map((least, i) => {
  if (i === BINS.length - 1) return `>${least - 1}`;
  const most = BINS[i + 1] - 1;
  return most === least ? String(least) : `${least}–${most}`;
});

/** The dishes by their number of survivors: bars for the reader's tray once the drug has come, dashes for what
 *  the model expects, rings for experiment 23 (`measured`). */
export function CountView({
  bins,
  expected,
  measured,
}: {
  bins: readonly number[] | null;
  expected: readonly number[];
  measured: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.resistance.count.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const model = expected.map((share) => CULTURES * share);
  const most = Math.max(...model, ...(bins ?? []), ...(measured ? LD_BINS : []));
  const top = most > 45 ? 90 : 45;
  const step = (COUNT.right - COUNT.left) / BINS.length;
  const x = (i: number) => COUNT.left + (i + 0.5) * step;
  const y = (dishes: number) => COUNT.base - (dishes / top) * (COUNT.base - COUNT.top);
  return (
    <svg
      viewBox={`0 0 ${COUNT.width} ${COUNT.height}`}
      role="img"
      aria-label={t("experiments.resistance.view_count")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={13} fontSize={10} className="fill-current">
        {v("axis_dishes")}
      </text>
      {[0, top / 3, (2 * top) / 3, top].map((dishes) => (
        <g key={dishes}>
          <line
            x1={COUNT.left}
            y1={y(dishes)}
            x2={COUNT.right}
            y2={y(dishes)}
            stroke="currentColor"
            strokeOpacity={dishes === 0 ? 1 : 0.2}
          />
          <text x={COUNT.left - 4} y={y(dishes) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {n(dishes)}
          </text>
        </g>
      ))}
      {BINS.map((least, i) => (
        <g key={least}>
          {bins && bins[i] > 0 && (
            <rect
              x={x(i) - 0.36 * step}
              y={y(bins[i])}
              width={0.72 * step}
              height={COUNT.base - y(bins[i])}
              fill={hue(RESISTANT_HUE)}
              fillOpacity={0.6}
            />
          )}
          <line
            x1={x(i) - 0.42 * step}
            y1={y(model[i])}
            x2={x(i) + 0.42 * step}
            y2={y(model[i])}
            stroke={hue(MODEL_HUE)}
            strokeWidth={2.4}
          />
          {measured && (
            <circle
              cx={x(i)}
              cy={y(LD_BINS[i])}
              r={4}
              fill="var(--bg-surface-2)"
              stroke="currentColor"
              strokeWidth={1.8}
            />
          )}
          <text x={x(i)} y={COUNT.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {BIN_NAMES[i]}
          </text>
        </g>
      ))}
      <text x={COUNT.right} y={COUNT.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {v("axis_survivors")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: two trees of four doublings. */
const TRICK = { width: 340, height: 176, wide: 156, gap: 16, left: 6, top: 30, down: 27, doublings: 4 };

/** One cell and its offspring over four doublings; from the cell `index` of `level` on, the family is resistant. */
function Tree({ left, level, index }: { left: number; level: number; index: number }) {
  const hue = useChartHue();
  const x = (l: number, i: number) => left + ((i + 0.5) / 2 ** l) * TRICK.wide;
  const y = (l: number) => TRICK.top + l * TRICK.down;
  const cells = Array.from({ length: TRICK.doublings + 1 }, (_, l) =>
    Array.from({ length: 2 ** l }, (_, i) => ({ l, i, resistant: l >= level && i >> (l - level) === index })),
  ).flat();
  return (
    <g>
      {cells
        .filter(({ l }) => l > 0)
        .map(({ l, i }) => (
          <line
            key={`${l}-${i}`}
            x1={x(l - 1, i >> 1)}
            y1={y(l - 1)}
            x2={x(l, i)}
            y2={y(l)}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
        ))}
      {cells.map(({ l, i, resistant }) => (
        <circle
          key={`${l}-${i}`}
          cx={x(l, i)}
          cy={y(l)}
          r={4}
          fill={resistant ? hue(RESISTANT_HUE) : "var(--bg-surface-2)"}
          stroke={resistant ? hue(RESISTANT_HUE) : "currentColor"}
          strokeWidth={1.4}
        />
      ))}
    </g>
  );
}

/** The same single mutation, in the first doubling and in the last: eight survivors of sixteen, or one. */
export function TrickView() {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.resistance.trick.${key}`);
  const right = TRICK.left + TRICK.wide + TRICK.gap;
  const words = [
    { at: TRICK.left, over: v("early"), under: v("eight") },
    { at: right, over: v("late"), under: v("one") },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.resistance.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Tree left={TRICK.left} level={1} index={0} />
      <Tree left={right} level={4} index={6} />
      {words.map(({ at, over, under }) => (
        <g key={at} fontSize={11} textAnchor="middle" className="fill-current">
          <text x={at + TRICK.wide / 2} y={16}>
            {over}
          </text>
          <text x={at + TRICK.wide / 2} y={TRICK.height - 14} fontWeight={600}>
            {under}
          </text>
        </g>
      ))}
    </svg>
  );
}
