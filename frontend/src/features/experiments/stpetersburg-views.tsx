/**
 * The drawings of the page "What is this game worth?": `GameView`, the last game's tosses and the average payment so far;
 * `StepsView`, what the short and the long games brought to that average; `WorthView`, what a bank with an end and one's own
 * wealth make of the endless average.
 *
 * Apart from `stpetersburg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `stpetersburg-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BANK_HIGH,
  BANK_LOW,
  MOST_GAMES,
  WEALTH_HIGH,
  bankValue,
  price,
  tosses,
  type Run,
} from "./simulate/stpetersburg";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the games' average, the rule of the binary logarithm, the stake; the bank and the wealth take the first two. */
export const MEAN_HUE = 0;
export const RULE_HUE = 1;
export const STAKE_HUE = 2;

const WIDTH = 340;
/** A chart's ends across. */
const LEFT = 32;
const RIGHT = 328;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;

/** Round numbers from naught up to `top`, five or six of them at most. */
function ticks(top: number): number[] {
  const ten = 10 ** Math.floor(Math.log10(top / 5));
  const step = ten * ([1, 2, 5].find((times) => times * ten * 5 >= top) ?? 10);
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
}

/** The faint lines of a chart's round values, each with its number at the left. */
function Scale({ top, y }: { top: number; y: (value: number) => number }) {
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current tabular-nums">
      {ticks(top).map((value) => (
        <g key={value}>
          <line
            x1={LEFT}
            x2={RIGHT}
            y1={y(value)}
            y2={y(value)}
            stroke="currentColor"
            strokeOpacity={value === 0 ? 1 : 0.2}
          />
          <text x={LEFT - 4} y={y(value) + 4} textAnchor="end">
            {formatNumber(value, value > 0 && top < 5 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The coins of a row, and the average's chart in the games' drawing. */
const COINS = { row: 17, pitch: 19, top: 34 } as const;
const MEAN = { top: 88, foot: 240 } as const;
const GAME_TICKS = [1, 100, 10_000, 1_000_000];

/**
 * The last game: a ring for every tails, a filled coin for the heads that ended it, and what it paid. Under it the average
 * payment of the games so far over their number, on a logarithmic track, with the binary logarithm and the stake beside it.
 */
export function GameView({ seed, games, series, stake }: { seed: number; games: number; series: Run; stake: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 0, locale);
  const v = (key: string, values?: Record<string, string>) => t(`experiments.stpetersburg.view.${key}`, values);
  const took = tosses(seed, games);
  const top = Math.max(25, 1.1 * stake, ...series.trail.map(([, mean]) => 1.05 * mean));
  const y = (value: number) => MEAN.foot - ((MEAN.foot - MEAN.top) * value) / top;
  const x = (count: number) => LEFT + ((RIGHT - LEFT) * Math.log2(count)) / Math.log2(MOST_GAMES);
  const [last, mean] = series.trail[series.trail.length - 1];
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 278`}
      role="img"
      aria-label={v("game")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} fill="var(--text-primary)" className="tabular-nums">
        <text x={10} y={17}>
          {v("number", { game: n(games) })}
        </text>
        <text x={RIGHT} y={17} textAnchor="end">
          {v("paid", { paid: n(2 ** took) })}
        </text>
      </g>
      {Array.from({ length: took }, (_, i) => (
        <circle
          key={i}
          data-testid="toss"
          cx={18 + COINS.pitch * (i % COINS.row)}
          cy={COINS.top + COINS.pitch * Math.floor(i / COINS.row)}
          r={7}
          fill={i === took - 1 ? hue(MEAN_HUE) : "none"}
          stroke={hue(MEAN_HUE)}
          strokeWidth={1.8}
        />
      ))}
      <text x={10} y={MEAN.top - 9} fontSize={11} className="fill-current">
        {v("mean")}
      </text>
      <Scale top={top} y={y} />
      <g fontSize={11} textAnchor="middle" className="fill-current tabular-nums">
        {GAME_TICKS.map((count) => (
          <text key={count} x={x(count)} y={MEAN.foot + 15} textAnchor={count === 1_000_000 ? "end" : "middle"}>
            {n(count)}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={MEAN.foot + 31}>
          {v("games")}
        </text>
      </g>
      <line
        x1={LEFT}
        x2={RIGHT}
        y1={y(0)}
        y2={y(Math.log2(MOST_GAMES))}
        stroke={hue(RULE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <line x1={LEFT} x2={RIGHT} y1={y(stake)} y2={y(stake)} stroke={hue(STAKE_HUE)} strokeWidth={1.5} />
      <polyline
        points={series.trail.map(([count, value]) => `${x(count)},${y(value)}`).join(" ")}
        fill="none"
        stroke={hue(MEAN_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={x(last)} cy={y(mean)} r={4} fill={hue(MEAN_HUE)} />
    </svg>
  );
}

/** The steps' chart: its top and its foot, and the fewest columns. */
const STEP = { top: 28, foot: 180, fewest: 10 } as const;

/** What the games of one toss, of two, of three … brought to the average, francs a game; the dashed line is the one franc each
 *  of them brings over all games there are. */
export function StepsView({ series, games }: { series: Run; games: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shares = series.counts.map((count, i) => (count * 2 ** (i + 1)) / games);
  const longest = Math.log2(series.largest);
  const columns = Math.max(STEP.fewest, longest);
  const pitch = (RIGHT - LEFT) / columns;
  const top = Math.max(2, 1.1 * Math.max(...shares));
  const y = (value: number) => STEP.foot - ((STEP.foot - STEP.top) * value) / top;
  const every = columns > 16 ? 2 : 1;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 216`}
      role="img"
      aria-label={t("experiments.stpetersburg.view.steps")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={16} fontSize={11} className="fill-current">
        {t("experiments.stpetersburg.view.share")}
      </text>
      <Scale top={top} y={y} />
      {shares.slice(0, columns).map((share, i) => (
        <rect
          key={i}
          x={LEFT + pitch * i + 0.12 * pitch}
          y={y(share)}
          width={0.76 * pitch}
          height={STEP.foot - y(share)}
          fill={hue(MEAN_HUE)}
        />
      ))}
      <line x1={LEFT} x2={RIGHT} y1={y(1)} y2={y(1)} stroke={hue(RULE_HUE)} strokeWidth={1.8} strokeDasharray="5 4" />
      <g fontSize={11} textAnchor="middle" className="fill-current tabular-nums">
        {Array.from({ length: columns }, (_, i) =>
          i % every === 0 ? (
            <text key={i} x={LEFT + pitch * (i + 0.5)} y={STEP.foot + 15}>
              {i + 1}
            </text>
          ) : null,
        )}
        <text x={(LEFT + RIGHT) / 2} y={STEP.foot + 30}>
          {t("experiments.stpetersburg.view.tosses")}
        </text>
      </g>
    </svg>
  );
}

/** The worth's chart: its top and foot, the francs at the top, and the money at the ticks, in powers of ten. */
const WORTH = { top: 28, foot: 196, high: 50 } as const;
const MONEY: readonly (readonly [number, string])[] = [
  [3, "10³"],
  [6, "10⁶"],
  [9, "10⁹"],
  [12, "10¹²"],
];

/** Where a power of ten of francs, and a worth, stand in that chart. */
const moneyX = (power: number) =>
  LEFT + ((RIGHT - LEFT) * (power - Math.log10(BANK_LOW))) / Math.log10(BANK_HIGH / BANK_LOW);
const worthY = (value: number) => WORTH.foot - ((WORTH.foot - WORTH.top) * value) / WORTH.high;

/** A worth over the money from the lowest bank up to `highest`, eight points to every tenfold. */
function curve(highest: number, worth: (money: number) => number): string {
  const tenfolds = Math.round(Math.log10(highest / BANK_LOW));
  return Array.from({ length: 8 * tenfolds + 1 }, (_, i) => Math.log10(BANK_LOW) + i / 8)
    .map((power) => `${moneyX(power)},${worthY(worth(Math.min(highest, 10 ** power)))}`)
    .join(" ");
}

/** What a game is worth over the money there is: paid by a bank that has no more than that, or played by someone who owns that
 *  much, by Bernoulli's logarithm. */
export function WorthView({ bank, wealth }: { bank: number; wealth: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const banks = useMemo(() => curve(BANK_HIGH, bankValue), []);
  const purses = useMemo(() => curve(WEALTH_HIGH, price), []);
  const [atBank, paid] = [moneyX(Math.log10(bank)), bankValue(bank)];
  const [atWealth, most] = [moneyX(Math.log10(wealth)), price(wealth)];
  const near = atBank < LEFT + 60;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 234`}
      role="img"
      aria-label={t("experiments.stpetersburg.view.worth")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={16} fontSize={11} className="fill-current">
        {t("experiments.stpetersburg.view.francs")}
      </text>
      <Scale top={WORTH.high} y={worthY} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        {MONEY.map(([power, words]) => (
          <text key={power} x={moneyX(power)} y={WORTH.foot + 15}>
            {words}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={WORTH.foot + 31}>
          {t("experiments.stpetersburg.view.money")}
        </text>
      </g>
      <polyline points={banks} fill="none" stroke={hue(MEAN_HUE)} strokeWidth={2} />
      <polyline points={purses} fill="none" stroke={hue(RULE_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <circle cx={atBank} cy={worthY(paid)} r={5} fill={hue(MEAN_HUE)} />
      <circle cx={atWealth} cy={worthY(most)} r={5} fill={hue(RULE_HUE)} />
      <g fontSize={12} fill="var(--text-primary)" className="font-semibold tabular-nums" style={HALO}>
        <text x={near ? atBank : atBank - 8} y={worthY(paid) - (near ? 22 : 8)} textAnchor={near ? "start" : "end"}>
          {formatNumber(paid, 1, locale)}
        </text>
        <text x={atWealth + 8} y={worthY(most) + 12}>
          {formatNumber(most, 1, locale)}
        </text>
      </g>
    </svg>
  );
}
