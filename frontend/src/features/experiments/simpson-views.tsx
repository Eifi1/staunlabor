/**
 * The drawings of better, and yet worse: `MixView` (both sides as filled squares), `LineView` (every mix of easy and hard on
 * one line a side), `ResultTable` and `DepartmentView` (Berkeley's six departments, the trick).
 *
 * Apart from `simpson-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `simpson-sections.tsx` the text below it. Every number drawn is the port's (`simulate/simpson.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Admissions, Mix, Outcome } from "./simulate/simpson";
import { STAGE, VIEW_FRAME } from "./stage";

/** Drawn 400 wide with words of 11, so that on a phone's 350 px they are still 9 px high. */
const WIDTH = 400;
const FONT = 11;
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
/** The kinds' colours, the sides', and the sexes'. */
export const EASY_HUE = 2;
export const HARD_HUE = 4;
const A_HUE = 0;
const B_HUE = 1;
export const WOMEN_HUE = A_HUE;
export const MEN_HUE = B_HUE;

/** A per cent with one decimal, as the page writes it everywhere. */
export function usePercent(): (value: number, digits?: number) => string {
  const locale = useLocale();
  return (value, digits = 1) => `${formatNumber(value, digits, locale)}\u00a0%`;
}

const SQUARE = { side: 184, gap: 16, left: 8, top: 30, height: 200, foot: 262 } as const;

/** One side: a square as wide as all its cases, split into easy and hard, each filled as high as its rate. */
function SideSquare({ x, name, easy, hard, share, total }: SideSquareProps) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const percent = usePercent();
  const base = SQUARE.top + SQUARE.height;
  const split = SQUARE.side * (1 - share / 100);
  const kinds = [
    { key: "easy", from: x, wide: split, rate: easy, colour: hue(EASY_HUE) },
    { key: "hard", from: x + split, wide: SQUARE.side - split, rate: hard, colour: hue(HARD_HUE) },
  ];
  const level = base - (total / 100) * SQUARE.height;
  return (
    <g>
      <text x={x} y={SQUARE.top - 10} fontSize={FONT + 3} fontWeight={600} className="fill-current">
        {name}: {percent(total)}
      </text>
      {kinds.map(({ key, from, wide, rate, colour }) => (
        <g key={key} fill={colour}>
          <rect x={from} y={SQUARE.top} width={wide} height={SQUARE.height} fillOpacity={0.15} />
          <rect
            x={from}
            y={base - (rate / 100) * SQUARE.height}
            width={wide}
            height={(rate / 100) * SQUARE.height}
            fillOpacity={0.75}
          />
        </g>
      ))}
      <rect x={x} y={SQUARE.top} width={SQUARE.side} height={SQUARE.height} fill="none" stroke="currentColor" />
      <line
        x1={x}
        y1={level}
        x2={x + SQUARE.side}
        y2={level}
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        strokeOpacity={0.8}
      />
      <line
        x1={x}
        y1={level}
        x2={x + SQUARE.side}
        y2={level}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <g fontSize={FONT} className="fill-current">
        <text x={x} y={base + 15}>
          {t("experiments.simpson.kinds.easy")}
        </text>
        <text x={x + SQUARE.side} y={base + 15} textAnchor="end">
          {t("experiments.simpson.kinds.hard")}
        </text>
        <text x={x} y={base + 28}>
          {percent(100 - share)}
        </text>
        <text x={x + SQUARE.side} y={base + 28} textAnchor="end">
          {percent(share)}
        </text>
      </g>
    </g>
  );
}

interface SideSquareProps {
  x: number;
  name: string;
  easy: number;
  hard: number;
  share: number;
  total: number;
}

/** Both sides beside each other: the widths are the mix, the filled area is the rate altogether. */
export function MixView({ mix, shown }: { mix: Mix; shown: Outcome }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${SQUARE.foot + 6}`}
      role="img"
      aria-label={t("experiments.simpson.view_mix")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SideSquare
        x={SQUARE.left}
        name="A"
        easy={mix.easy_a}
        hard={mix.hard_a}
        share={mix.share_a}
        total={shown.total_a}
      />
      <SideSquare
        x={SQUARE.left + SQUARE.side + SQUARE.gap}
        name="B"
        easy={mix.easy_b}
        hard={mix.hard_b}
        share={mix.share_b}
        total={shown.total_b}
      />
    </svg>
  );
}

const PLOT = { left: 40, right: 372, top: 12, base: 212, height: 250 } as const;
const TICKS = [0, 20, 40, 60, 80, 100];
/** The letters at the lines' ends keep this far apart. */
const LETTER = 12;

/** Two letters beside two heights, pushed apart around their middle where they would lie on each other. */
function apart(a: number, b: number): [number, number] {
  const middle = Math.min(PLOT.base - LETTER / 2, Math.max(PLOT.top + LETTER / 2, (a + b) / 2));
  if (Math.abs(a - b) >= LETTER) return [a, b];
  return a <= b ? [middle - LETTER / 2, middle + LETTER / 2] : [middle + LETTER / 2, middle - LETTER / 2];
}

/** Each side's rate altogether against its share of hard cases: a straight line, and the point where the side stands on it. */
export function LineView({ mix, shown }: { mix: Mix; shown: Outcome }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (share: number) => PLOT.left + (share / 100) * (PLOT.right - PLOT.left);
  const y = (rate: number) => PLOT.base - (rate / 100) * (PLOT.base - PLOT.top);
  const sides = [
    { name: "A", easy: mix.easy_a, hard: mix.hard_a, share: mix.share_a, total: shown.total_a, colour: hue(A_HUE) },
    { name: "B", easy: mix.easy_b, hard: mix.hard_b, share: mix.share_b, total: shown.total_b, colour: hue(B_HUE) },
  ];
  const starts = apart(y(mix.easy_a), y(mix.easy_b));
  const ends = apart(y(mix.hard_a), y(mix.hard_b));
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.simpson.view_lines")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g stroke="currentColor" strokeOpacity={0.2}>
        {TICKS.map((tick) => (
          <line key={tick} x1={PLOT.left} y1={y(tick)} x2={PLOT.right} y2={y(tick)} />
        ))}
      </g>
      <g fontSize={FONT} className="fill-current">
        {TICKS.map((tick) => (
          <text key={tick} x={PLOT.left - 18} y={y(tick) + 4} textAnchor="end">
            {tick}
          </text>
        ))}
        {TICKS.map((tick) => (
          <text key={tick} x={x(tick)} y={PLOT.base + 14} textAnchor="middle">
            {tick}
          </text>
        ))}
        <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.base + 31} textAnchor="middle">
          {t("experiments.simpson.axis_share")}
        </text>
      </g>
      <line
        x1={PLOT.left}
        y1={y(shown.total_a)}
        x2={PLOT.right}
        y2={y(shown.total_a)}
        stroke={hue(A_HUE)}
        strokeDasharray="5 4"
      />
      {sides.map(({ name, easy, hard, share, total, colour }, i) => (
        <g key={name}>
          <line x1={x(0)} y1={y(easy)} x2={x(100)} y2={y(hard)} stroke={colour} strokeWidth={2} />
          <line x1={x(share)} y1={y(total)} x2={x(share)} y2={PLOT.base} stroke={colour} strokeDasharray="1 3" />
          <circle cx={x(share)} cy={y(total)} r={6} fill={colour} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
          <g fontSize={FONT + 1} fontWeight={600} fill={colour}>
            <text x={PLOT.left - 5} y={starts[i] + 4} textAnchor="end">
              {name}
            </text>
            <text x={PLOT.right + 6} y={ends[i] + 4}>
              {name}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Kind by kind and altogether: both rates, and who is ahead. */
export function ResultTable({ mix, shown }: { mix: Mix; shown: Outcome }) {
  const { t } = useTranslation();
  const percent = usePercent();
  const p = (key: string) => t(`experiments.simpson.table.${key}`);
  const rows = [
    { key: "easy", a: mix.easy_a, b: mix.easy_b, ahead: shown.easy },
    { key: "hard", a: mix.hard_a, b: mix.hard_b, ahead: shown.hard },
    { key: "all", a: shown.total_a, b: shown.total_b, ahead: shown.all },
  ];
  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="pb-1 text-left text-caption text-muted">{p("caption")}</caption>
      <thead className="text-left text-caption text-muted">
        <tr>
          <th className="py-1 pr-2 font-normal">{p("kind")}</th>
          <th className="py-1 pr-2 font-normal">A</th>
          <th className="py-1 pr-2 font-normal">B</th>
          <th className="py-1 font-normal">{p("ahead")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, a, b, ahead }) => (
          <tr key={key} className="border-t border-subtle">
            <th scope="row" className="py-1 pr-2 text-left font-normal">
              {p(key)}
            </th>
            <td className="py-1 pr-2 whitespace-nowrap">{percent(a)}</td>
            <td className="py-1 pr-2 whitespace-nowrap">{percent(b)}</td>
            <td className="py-1">{ahead === 0 ? "–" : ahead > 0 ? "A" : "B"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Drawn within a card, narrower than the play's views: so the words are larger here. */
const DEPARTMENT = { left: 66, right: 384, first: 22, row: 36, offset: 8, foot: 30, font: 12 } as const;
/** A point's area is the share of all applications: this many units of radius for the root of a per cent. */
const POINT = 1.6;

/** Women's and men's rate in every department, the points as large as the share of their applications; and put together. */
export function DepartmentView({ shown }: { shown: Admissions }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const percent = usePercent();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.simpson.departments.${key}`, o);
  const x = (rate: number) => DEPARTMENT.left + (rate / 100) * (DEPARTMENT.right - DEPARTMENT.left);
  const y = (row: number) => DEPARTMENT.first + row * DEPARTMENT.row;
  const count = shown.departments.length;
  const base = y(count + 1) + 22;
  const sums = [
    { key: "all", women: shown.women, men: shown.men },
    { key: "same", women: shown.same_women, men: shown.same_men },
  ];
  /** Women above, men below, the letters' row between. */
  const pair = (row: number, women: ReactNode, men: ReactNode) => (
    <>
      <g transform={`translate(0 ${y(row) - DEPARTMENT.offset})`} fill={hue(WOMEN_HUE)}>
        {women}
      </g>
      <g transform={`translate(0 ${y(row) + DEPARTMENT.offset})`} fill={hue(MEN_HUE)}>
        {men}
      </g>
    </>
  );
  const sumMark = (rate: number) => (
    <>
      <circle cx={x(rate)} r={5} />
      <text x={x(rate) + 9} y={4} fontSize={DEPARTMENT.font} className="fill-current" {...HALO}>
        {percent(rate, 0)}
      </text>
    </>
  );
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${base + DEPARTMENT.foot}`}
      role="img"
      aria-label={t("experiments.simpson.view_departments")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g stroke="currentColor" strokeOpacity={0.2}>
        {TICKS.map((tick) => (
          <line key={tick} x1={x(tick)} y1={4} x2={x(tick)} y2={base} />
        ))}
      </g>
      <line x1={8} y1={y(count) - 18} x2={WIDTH - 8} y2={y(count) - 18} stroke="currentColor" strokeOpacity={0.6} />
      {shown.departments.map(({ name, men, women, men_share, women_share }, row) => (
        <g key={name}>
          <text x={8} y={y(row) + 4} fontSize={DEPARTMENT.font} className="fill-current">
            {p("name", { name })}
          </text>
          {pair(
            row,
            <circle cx={x(women)} r={POINT * Math.sqrt(women_share)} fillOpacity={0.8} />,
            <circle cx={x(men)} r={POINT * Math.sqrt(men_share)} fillOpacity={0.8} />,
          )}
        </g>
      ))}
      {sums.map(({ key, women, men }, i) => (
        <g key={key}>
          <text
            x={8}
            y={y(count + i) + 4}
            fontSize={DEPARTMENT.font}
            fontWeight={600}
            className="fill-current"
            {...HALO}
          >
            {p(key)}
          </text>
          {pair(count + i, sumMark(women), sumMark(men))}
        </g>
      ))}
      <g fontSize={DEPARTMENT.font} className="fill-current">
        {TICKS.map((tick) => (
          <text key={tick} x={x(tick)} y={base + 13} textAnchor="middle">
            {tick}
          </text>
        ))}
        <text x={(DEPARTMENT.left + DEPARTMENT.right) / 2} y={base + 26} textAnchor="middle">
          {p("axis")}
        </text>
      </g>
    </svg>
  );
}
