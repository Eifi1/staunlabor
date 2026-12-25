/**
 * The drawings of whoever has less is likelier to lose: `GameView` (both purses
 * and the way of the chips, round by round, between the two ends),
 * `ChanceChart` (the chance to end with every chip over one's own share) and
 * `FinerChart` (the same quarter of the money in ever finer chips).
 *
 * Apart from `ruin-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ruin-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/ruin.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chance, ended, type Coin, type Run, type Table } from "./simulate/ruin";
import { STAGE, VIEW_FRAME } from "./stage";

/** The chart hues: one's own purse blue, the other ochre; the coins green, red and purple; everything at once magenta. */
const MINE_HUE = 2;
const OTHER_HUE = 3;
const COIN_HUES: Record<Coin, number> = { fair: 0, zero: 4, zeros: 1 };
const ALL_HUE = 6;
/** Each coin's line, told apart without its colour too. */
const COIN_DASHES: Record<Coin, string | undefined> = { fair: undefined, zero: "7 3", zeros: "2 3" };
const COIN_NAMES: readonly Coin[] = ["fair", "zero", "zeros"];

/** The game's drawing in its own units: the purses' bar above, the way of the chips under it. */
const SCENE = { width: 400, height: 240, left: 34, right: 388, bar: 26, barHeight: 16, top: 74, foot: 210 };
/** The rounds the way's axis starts with; it doubles as the game goes on. */
const FIRST_ROUNDS = 10;
/** The most points a way is drawn with. */
const MOST_POINTS = 500;

/** The rounds the axis spans: 10, 20, 40 …, the first that holds the game so far. */
function spanOf(rounds: number): number {
  let span = FIRST_ROUNDS;
  while (span < rounds) span *= 2;
  return span;
}

/** The way as a polyline's points, thinned to at most {@link MOST_POINTS}, its last round always among them. */
function wayPoints(way: number[], x: (round: number) => number, y: (chips: number) => number): string {
  const stride = Math.ceil(way.length / MOST_POINTS);
  const last = way.length - 1;
  const points: string[] = [];
  for (let n = 0; n < last; n += stride) points.push(`${x(n).toFixed(1)},${y(way[n]).toFixed(1)}`);
  points.push(`${x(last).toFixed(1)},${y(way[last]).toFixed(1)}`);
  return points.join(" ");
}

/**
 * Above, every chip as one bar, one's own part from the left, the other's from
 * the right. Under it the chips in one's own purse over the rounds of this
 * game: at the foot the purse is empty, at the top the other's is; beside each
 * end how many games stopped there. The dashed line is the start.
 */
export function GameView({ table, run, way }: { table: Table; run: Run; way: number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, n: number) => t(`experiments.ruin.scene.${key}`, { n: formatNumber(n, 0, locale) });
  const total = table.mine + table.other;
  const span = spanOf(run.rounds);
  const x = (round: number) => SCENE.left + (round / span) * (SCENE.right - SCENE.left);
  const y = (chips: number) => SCENE.foot - (chips / total) * (SCENE.foot - SCENE.top);
  const split = SCENE.left + (run.chips / total) * (SCENE.right - SCENE.left);
  const start = y(table.mine);
  const over = ended(table, run);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ruin.view_game")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={18} fontSize={13} fontWeight={600} className="fill-current">
        {s("mine", run.chips)}
      </text>
      <text x={SCENE.right} y={18} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {s("other", total - run.chips)}
      </text>
      <rect x={SCENE.left} y={SCENE.bar} width={split - SCENE.left} height={SCENE.barHeight} fill={hue(MINE_HUE)} />
      <rect x={split} y={SCENE.bar} width={SCENE.right - split} height={SCENE.barHeight} fill={hue(OTHER_HUE)} />
      <text x={SCENE.left} y={SCENE.top - 9} fontSize={12} className="fill-current">
        {s("top", run.won)}
      </text>
      <text x={SCENE.left} y={SCENE.foot + 19} fontSize={12} className="fill-current">
        {s("foot", run.games - run.won)}
      </text>
      <text x={SCENE.right} y={SCENE.foot + 19} fontSize={12} textAnchor="end" className="fill-current">
        {s(over ? "over" : "round", run.rounds)}
      </text>
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.right} y2={SCENE.top} stroke={hue(MINE_HUE)} strokeWidth={2.5} />
      <line
        x1={SCENE.left}
        y1={SCENE.foot}
        x2={SCENE.right}
        y2={SCENE.foot}
        stroke={hue(OTHER_HUE)}
        strokeWidth={2.5}
      />
      <line x1={SCENE.left} y1={start} x2={SCENE.right} y2={start} stroke="currentColor" strokeDasharray="4 4" />
      {[0, table.mine, total]
        .filter((chips) => chips !== table.mine || (SCENE.foot - start > 12 && start - SCENE.top > 12))
        .map((chips) => (
          <text key={chips} x={SCENE.left - 5} y={y(chips) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(chips, 0, locale)}
          </text>
        ))}
      <polyline
        points={wayPoints(way, x, y)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx={x(run.rounds)} cy={y(run.chips)} r={5} fill={hue(MINE_HUE)} />
    </svg>
  );
}

/** What each line of a chart is, as words beside a piece of it: under the chart, where every language has room. */
function Legend({ items }: { items: { key: string; hue: number; dash?: string; label: string }[] }) {
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 8" width={24} height={8} aria-hidden="true">
            <line x1={0} y1={4} x2={24} y2={4} stroke={hue(item.hue)} strokeWidth={2.5} strokeDasharray={item.dash} />
          </svg>
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Both charts' frame, in its own units. */
const CHART = { width: 400, height: 220, left: 44, right: 384, base: 172, top: 14 };

/** A chart's level lines with their per cents at the left. */
function Levels({ shares, y }: { shares: readonly number[]; y: (share: number) => number }) {
  const locale = useLocale();
  return (
    <>
      {shares.map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share)}
            x2={CHART.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 0.8 : 0.2}
          />
          <text x={CHART.left - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
    </>
  );
}

/** The words under a chart's foot. */
function FootLabel({ children }: { children: string }) {
  return (
    <text
      x={(CHART.left + CHART.right) / 2}
      y={CHART.base + 38}
      fontSize={12}
      textAnchor="middle"
      className="fill-current"
    >
      {children}
    </text>
  );
}

/**
 * The chance to end with every chip over the chips in one's own purse, all the
 * chips the reader set shared out in every way, for the three coins at the
 * chosen stake. The dot is the reader's setting; the ring the share of the
 * games played so far that emptied the other's purse.
 */
export function ChanceChart({ table, run }: { table: Table; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const total = table.mine + table.other;
  const x = (chips: number) => CHART.left + (chips / total) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const here = x(table.mine);
  const color = hue(COIN_HUES[table.coin]);
  const curve = (coin: Coin) =>
    Array.from({ length: total + 1 }, (_, chips) => {
      const share = chance(chips, total - chips, coin, table.stake);
      return `${x(chips).toFixed(1)},${y(share).toFixed(1)}`;
    }).join(" ");
  const ticks = [0, table.mine, total].filter(
    (chips) => chips !== table.mine || (here - CHART.left > 22 && CHART.right - here > 26),
  );
  return (
    <div className="space-y-1">
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.ruin.view_chance")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Levels shares={[0, 0.25, 0.5, 0.75, 1]} y={y} />
        <line x1={here} y1={CHART.top} x2={here} y2={CHART.base} stroke="currentColor" strokeOpacity={0.35} />
        {ticks.map((chips) => (
          <text key={chips} x={x(chips)} y={CHART.base + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(chips, 0, locale)}
          </text>
        ))}
        <FootLabel>{t("experiments.ruin.chart.axis")}</FootLabel>
        {COIN_NAMES.map((coin) => (
          <polyline
            key={coin}
            points={curve(coin)}
            fill="none"
            stroke={hue(COIN_HUES[coin])}
            strokeWidth={coin === table.coin ? 3 : 1.8}
            strokeDasharray={COIN_DASHES[coin]}
          />
        ))}
        <circle cx={here} cy={y(chance(table.mine, table.other, table.coin, table.stake))} r={5} fill={color} />
        {run.games > 0 && (
          <circle cx={here} cy={y(run.won / run.games)} r={8} fill="none" stroke="currentColor" strokeWidth={2} />
        )}
      </svg>
      <Legend
        items={COIN_NAMES.map((coin) => ({
          key: coin,
          hue: COIN_HUES[coin],
          dash: COIN_DASHES[coin],
          label: t(`experiments.ruin.play.coins.${coin}`),
        }))}
      />
    </div>
  );
}

/** The trick's setting: the other purse holds three times as many chips, at most what a purse holds. */
const TIMES = 3;
const MOST_FINE = 25;

/**
 * A quarter of all the money, changed into ever finer chips, one of them staked
 * a round: with the fair coin the chance stays a quarter, with a zero it falls
 * away; everything staked on red each time, one zero, for comparison.
 */
export function FinerChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (chips: number) => CHART.left + 6 + ((chips - 1) / (MOST_FINE - 1)) * (CHART.right - CHART.left - 12);
  const y = (share: number) => CHART.base - (share / 0.3) * (CHART.base - CHART.top);
  const curve = (coin: Coin) =>
    Array.from({ length: MOST_FINE }, (_, i) => {
      const share = chance(i + 1, TIMES * (i + 1), coin, "one");
      return `${x(i + 1).toFixed(1)},${y(share).toFixed(1)}`;
    }).join(" ");
  const all = y(chance(1, TIMES, "zero", "all"));
  return (
    <div className="space-y-1">
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.ruin.view_finer")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <Levels shares={[0, 0.1, 0.2, 0.3]} y={y} />
        {[1, 5, 10, 15, 20, 25].map((chips) => (
          <text key={chips} x={x(chips)} y={CHART.base + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(chips, 0, locale)}
          </text>
        ))}
        <FootLabel>{t("experiments.ruin.finer.axis")}</FootLabel>
        <line
          x1={x(1)}
          y1={all}
          x2={x(MOST_FINE)}
          y2={all}
          stroke={hue(ALL_HUE)}
          strokeWidth={2}
          strokeDasharray="10 4 2 4"
        />
        {COIN_NAMES.map((coin) => (
          <polyline
            key={coin}
            points={curve(coin)}
            fill="none"
            stroke={hue(COIN_HUES[coin])}
            strokeWidth={2.5}
            strokeDasharray={COIN_DASHES[coin]}
          />
        ))}
      </svg>
      <Legend
        items={[
          ...COIN_NAMES.map((coin) => ({
            key: coin as string,
            hue: COIN_HUES[coin],
            dash: COIN_DASHES[coin],
            label: t(`experiments.ruin.play.coins.${coin}`),
          })),
          { key: "all", hue: ALL_HUE, dash: "10 4 2 4", label: t("experiments.ruin.finer.all") },
        ]}
      />
    </div>
  );
}
