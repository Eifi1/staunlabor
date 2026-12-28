/**
 * The drawings of the page "Good odds, too much staked": `PlayersView`, the money of a hundred players toss by toss; `GrowthView`, how
 * fast the middle and the average grow for every share staked.
 *
 * Apart from `howmuchbet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `howmuchbet-sections.tsx` the text below it.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { HowmuchbetRequest } from "@/shared/types/experiments";
import { MOST_TOSSES, START, figures, money, table } from "./simulate/howmuchbet";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the hundred players, the middle one of them, the average over all there could be. */
export const PLAYERS_HUE = 0;
export const MIDDLE_HUE = 1;
export const AVERAGE_HUE = 2;

const WIDTH = 340;
/** A chart's ends across. */
const LEFT = 38;
const RIGHT = 324;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** The players' chart: its top and foot; the powers of ten of francs it reaches down to and, the least that holds all, up to; and
 *  the tosses between two points of a line. */
const PURSES = { top: 28, foot: 236, low: -2, highs: [6, 10, 16], step: 3 } as const;
const TOSS_TICKS = [0, 100, 200, 300];
const POWERS: Record<number, string> = {
  0: "1",
  2: "10²",
  4: "10⁴",
  6: "10⁶",
  8: "10⁸",
  10: "10¹⁰",
  12: "10¹²",
  16: "10¹⁶",
};

const tossX = (toss: number) => LEFT + ((RIGHT - LEFT) * toss) / MOST_TOSSES;
/** The power of ten of an amount; what is under the chart's foot stays on it. */
const power = (francs: number) => Math.max(PURSES.low, Math.log10(francs));

/** Where a power of ten stands on a chart that reaches up to `high`. */
const purseY = (p: number, high: number) =>
  PURSES.foot - ((PURSES.foot - PURSES.top) * (p - PURSES.low)) / (high - PURSES.low);

/** The lines of all three hundred tosses, a point at every third: every player's, the middle one's and, in powers of ten, where the
 *  average's ends; and the power of ten the chart must reach up to. */
function courses(players: readonly (readonly number[])[], setup: HowmuchbetRequest) {
  const share = setup.share_pct;
  const at = Array.from({ length: MOST_TOSSES / PURSES.step + 1 }, (_, i) => PURSES.step * i);
  const lines = players.map((won) => at.map((n) => power(money(share, won[n], n - won[n]))));
  const middle = at.map((n) => {
    const wins = players.map((won) => won[n]).sort((a, b) => a - b);
    const half = wins.length / 2;
    const [one, other] = [wins[half - 1], wins[half]].map((won) => money(share, won, n - won));
    return power((one + other) / 2);
  });
  // The average's line is straight here: the same factor at every toss.
  const last = Math.log10(figures({ ...setup, tosses: MOST_TOSSES }).average);
  const most = Math.max(last, ...lines.map((line) => Math.max(...line)));
  const high = PURSES.highs.find((top) => top >= most) ?? 16;
  const path = (line: number[]) =>
    line.map((p, i) => `${tossX(PURSES.step * i).toFixed(1)},${purseY(p, high).toFixed(1)}`).join(" ");
  return { lines: lines.map(path), middle: path(middle), last, high };
}

/**
 * A hundred players, a line each, on a scale of powers of ten: their money from the first toss to the present one, the middle one's
 * line thick, the average over all the players there could be dashed, a dot where the middle one stands now. The scale is that of all three hundred tosses from the start,
 * so nothing shifts while they run.
 */
export function PlayersView({ setup, players }: { setup: HowmuchbetRequest; players: readonly (readonly number[])[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const v = (key: string) => t(`experiments.howmuchbet.view.${key}`);
  const { chance_pct, share_pct, tosses, seed } = setup;
  const { lines, middle, last, high } = useMemo(
    () => courses(players, { chance_pct, share_pct, seed, tosses: 0 }),
    [players, chance_pct, share_pct, seed],
  );
  const every = high === 16 ? 4 : 2;
  const y = (p: number) => purseY(p, high);
  const now = tossX(tosses);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 274`}
      role="img"
      aria-label={v("players")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={LEFT} y={PURSES.top - 2} width={now - LEFT} height={PURSES.foot - PURSES.top + 4} />
      </clipPath>
      <rect x={LEFT} y={y(0)} width={RIGHT - LEFT} height={PURSES.foot - y(0)} fill="currentColor" fillOpacity={0.12} />
      <text x={10} y={16} fontSize={11} className="fill-current">
        {v("francs")}
      </text>
      <g fontSize={11} className="fill-current">
        {Array.from({ length: high / every + 1 }, (_, i) => every * i).map((p) => (
          <g key={p}>
            <line x1={LEFT} x2={RIGHT} y1={y(p)} y2={y(p)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={LEFT - 5} y={y(p) + 4} textAnchor="end">
              {POWERS[p]}
            </text>
          </g>
        ))}
      </g>
      <line x1={LEFT} x2={RIGHT} y1={PURSES.foot} y2={PURSES.foot} stroke="currentColor" />
      <g fontSize={11} textAnchor="middle" className="fill-current tabular-nums">
        {TOSS_TICKS.map((toss) => (
          <text key={toss} x={tossX(toss)} y={PURSES.foot + 15}>
            {formatNumber(toss, 0, locale)}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={PURSES.foot + 30}>
          {v("tosses")}
        </text>
      </g>
      <g clipPath={`url(#${clip})`} fill="none" strokeLinejoin="round">
        <g stroke={hue(PLAYERS_HUE)} strokeWidth={0.8} strokeOpacity={0.4}>
          {lines.map((line, player) => (
            <polyline key={player} data-testid="player" points={line} />
          ))}
        </g>
        <line
          x1={LEFT}
          x2={RIGHT}
          y1={y(Math.log10(START))}
          y2={y(last)}
          stroke={hue(AVERAGE_HUE)}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
        <polyline points={middle} stroke={hue(MIDDLE_HUE)} strokeWidth={2.8} />
      </g>
      <circle cx={now} cy={y(power(table(setup, players).middle))} r={4.5} fill={hue(MIDDLE_HUE)} />
      <text x={LEFT + 6} y={(y(0) + PURSES.foot) / 2 + 4} fontSize={11} fill="var(--text-primary)" style={HALO}>
        {v("broke")}
      </text>
    </svg>
  );
}

/** The growth's chart: its top and foot, and the per cent a toss at them. */
const GROWTH = { top: 28, foot: 196, low: -4, high: 6 } as const;
const SHARES = Array.from({ length: 101 }, (_, share) => share);

const shareX = (share: number) => LEFT + ((RIGHT - LEFT) * share) / 100;
const growthY = (pct: number) =>
  GROWTH.foot - ((GROWTH.foot - GROWTH.top) * (pct - GROWTH.low)) / (GROWTH.high - GROWTH.low);

/** By how much the middle's and the average's money grow a toss, for every share staked: a dot where the middle grows fastest and a
 *  ring at the reader's share. */
export function GrowthView({ setup }: { setup: HowmuchbetRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const v = (key: string) => t(`experiments.howmuchbet.view.${key}`);
  const { chance_pct } = setup;
  const rows = useMemo(
    () => SHARES.map((share_pct) => figures({ chance_pct, share_pct, tosses: 0, seed: 0 })),
    [chance_pct],
  );
  const best = rows[0].best_pct;
  const here = rows[setup.share_pct].growth_pct;
  const line = (of: (row: (typeof rows)[number]) => number) =>
    rows.map((row, share) => `${shareX(share).toFixed(1)},${growthY(Math.max(-20, of(row))).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 232`}
      role="img"
      aria-label={v("growth")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={LEFT} y={GROWTH.top} width={RIGHT - LEFT} height={GROWTH.foot - GROWTH.top} />
      </clipPath>
      <text x={10} y={16} fontSize={11} className="fill-current">
        {v("per_toss")}
      </text>
      <g fontSize={11} className="fill-current tabular-nums">
        {[-4, -2, 0, 2, 4, 6].map((pct) => (
          <g key={pct}>
            <line
              x1={LEFT}
              x2={RIGHT}
              y1={growthY(pct)}
              y2={growthY(pct)}
              stroke="currentColor"
              strokeOpacity={pct === 0 ? 1 : 0.2}
            />
            <text x={LEFT - 5} y={growthY(pct) + 4} textAnchor="end">
              {formatNumber(pct, 0, locale)}
            </text>
          </g>
        ))}
        {[0, 25, 50, 75, 100].map((share) => (
          <text key={share} x={shareX(share)} y={GROWTH.foot + 15} textAnchor="middle">
            {formatNumber(share, 0, locale)}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={GROWTH.foot + 30} textAnchor="middle">
          {v("share")}
        </text>
      </g>
      <g clipPath={`url(#${clip})`} fill="none" strokeWidth={2}>
        <polyline points={line((row) => row.average_growth_pct)} stroke={hue(AVERAGE_HUE)} strokeDasharray="6 4" />
        <polyline points={line((row) => row.growth_pct)} stroke={hue(MIDDLE_HUE)} strokeWidth={2.8} />
      </g>
      <circle cx={shareX(best)} cy={growthY(rows[best].growth_pct)} r={4.5} fill={hue(MIDDLE_HUE)} />
      <circle
        cx={shareX(setup.share_pct)}
        cy={growthY(Math.max(GROWTH.low, here))}
        r={7}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
      />
    </svg>
  );
}
