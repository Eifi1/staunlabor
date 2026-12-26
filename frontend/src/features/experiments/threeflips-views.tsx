/**
 * The drawings of the page "Three coins against three": `GameView`, the two rows named, the tosses of the game and the share of
 * games the answer won; `CircleView`, which row each row beats, with the odds.
 *
 * Apart from `threeflips-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `threeflips-sections.tsx` the text below it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_GAMES, answer, duel, type Match } from "./simulate/threeflips";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the reader's row, the answer, the share expected in the long run. */
const FIRST_HUE = 0;
export const SECOND_HUE = 1;
export const EXPECTED_HUE = 2;

const WIDTH = 340;

/** A row of H and T in the letters of the reader's language. */
export function useLetters(): (row: string) => string {
  const { t } = useTranslation();
  const heads = t("experiments.threeflips.coin.heads");
  const tails = t("experiments.threeflips.coin.tails");
  return (row) => [...row].map((coin) => (coin === "H" ? heads : tails)).join("");
}

/** A coin: heads on a darker ground, tails on none, each with its letter; `ring` marks whose it is. */
function Coin({ x, y, coin, ring }: { x: number; y: number; coin: string; ring?: string }) {
  const letters = useLetters();
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={11}
        fill="currentColor"
        fillOpacity={coin === "H" ? 0.22 : 0}
        stroke={ring ?? "currentColor"}
        strokeWidth={ring ? 3 : 1}
      />
      <text x={x} y={y + 4.5} fontSize={13} textAnchor="middle" fill="var(--text-primary)" className="font-semibold">
        {letters(coin)}
      </text>
    </g>
  );
}

/** The tosses: how many stand in a line, how many lines, and where; the chart's ends below them. */
const COINS = { line: 12, lines: 2, pitch: 27, left: 21, top: 84 } as const;
const CHART = { left: 32, right: 328, top: 156, foot: 246 } as const;
const GAME_TICKS = [1, 10, 100, 1000, 10_000];
const SHARE_TICKS = [0, 50, 100];

const gameX = (games: number) => CHART.left + ((CHART.right - CHART.left) * Math.log10(games)) / Math.log10(MOST_GAMES);
const shareY = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;

/** What a game shows: the two rows named, its number, its tosses so far and whether one of the rows has come. */
export interface Shown {
  first: string;
  second: string;
  game: number;
  row: string;
  over: boolean;
}

/**
 * The two rows with the games each has won between them; the tosses of the game, the last 24 at most, the three that ended it
 * ringed in the winner's colour; and the share of games the answer won so far, on a logarithmic track.
 */
export function GameView({ shown, score }: { shown: Shown; score: Match | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.threeflips.view.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  const { first, second, game, row, over } = shown;
  const skipped = COINS.line * Math.max(0, Math.ceil(row.length / COINS.line) - COINS.lines);
  const winner = row.endsWith(second) ? hue(SECOND_HUE) : hue(FIRST_HUE);
  const played = score ? score.trail[score.trail.length - 1][0] : 0;
  const won = score?.won ?? 0;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 286`}
      role="img"
      aria-label={v("game")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} fill="var(--text-primary)">
        <text x={10} y={15}>
          {v("first")}
        </text>
        <text x={WIDTH - 10} y={15} textAnchor="end">
          {v("second")}
        </text>
        <text x={WIDTH / 2} y={39} fontSize={15} textAnchor="middle" className="font-semibold tabular-nums">
          {`${n(played - won)} : ${n(won)}`}
        </text>
        <text x={10} y={65} className="tabular-nums">
          {v("tosses", { game: n(game), toss: n(row.length) })}
        </text>
      </g>
      {[...first].map((coin, i) => (
        <Coin key={i} x={22 + 28 * i} y={34} coin={coin} ring={hue(FIRST_HUE)} />
      ))}
      {[...second].map((coin, i) => (
        <Coin key={i} x={WIDTH - 78 + 28 * i} y={34} coin={coin} ring={hue(SECOND_HUE)} />
      ))}
      {[...row.slice(skipped)].map((coin, i) => (
        <g key={skipped + i} data-testid="toss">
          <Coin
            x={COINS.left + COINS.pitch * (i % COINS.line)}
            y={COINS.top + COINS.pitch * Math.floor(i / COINS.line)}
            coin={coin}
            ring={over && skipped + i >= row.length - 3 ? winner : undefined}
          />
        </g>
      ))}
      <ShareChart score={score} chance={duel(first, second).chance} />
    </svg>
  );
}

/** The share of games the answer won after one game, two, ten …, and the share to expect in the long run. */
function ShareChart({ score, chance }: { score: Match | null; chance: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = (score?.trail ?? []).map(([games, won]) => [gameX(games), shareY(won / games)] as const);
  const last = points[points.length - 1];
  return (
    <g>
      <g fontSize={11} className="fill-current tabular-nums">
        <text x={10} y={144}>
          {t("experiments.threeflips.view.share")}
        </text>
        {SHARE_TICKS.map((percent) => (
          <g key={percent}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={shareY(percent / 100)}
              y2={shareY(percent / 100)}
              stroke="currentColor"
              strokeOpacity={percent === 0 ? 1 : 0.25}
            />
            <text x={CHART.left - 5} y={shareY(percent / 100) + 4} textAnchor="end">
              {percent}
            </text>
          </g>
        ))}
        {GAME_TICKS.map((games) => (
          <text key={games} x={gameX(games)} y={CHART.foot + 15} textAnchor="middle">
            {formatNumber(games, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.foot + 31} textAnchor="middle">
          {t("experiments.threeflips.view.games")}
        </text>
      </g>
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={shareY(chance)}
        y2={shareY(chance)}
        stroke={hue(EXPECTED_HUE)}
        strokeWidth={1.8}
        strokeDasharray="5 4"
      />
      <polyline
        points={points.map((point) => point.join(",")).join(" ")}
        fill="none"
        stroke={hue(SECOND_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {last && <circle cx={last[0]} cy={last[1]} r={4} fill={hue(SECOND_HUE)} />}
    </g>
  );
}

/** Where each row stands: the four that beat one another in a circle in the middle, beside each the one that only loses. */
const PLACES: Record<string, readonly [number, number]> = {
  HTH: [40, 34],
  HHT: [126, 34],
  THH: [214, 34],
  HHH: [300, 34],
  TTT: [40, 124],
  HTT: [126, 124],
  TTH: [214, 124],
  THT: [300, 124],
};
const BOX = { width: 60, height: 32 } as const;

/** An arrow from the answer to the row it beats, the odds beside it. */
function Beats({ row }: { row: string }) {
  const [toX, toY] = PLACES[row];
  const [fromX, fromY] = PLACES[answer(row)];
  const [dx, dy] = [Math.sign(toX - fromX), Math.sign(toY - fromY)];
  const [x1, y1] = [fromX + dx * (BOX.width / 2 + 3), fromY + dy * (BOX.height / 2 + 3)];
  const [x2, y2] = [toX - dx * (BOX.width / 2 + 3), toY - dy * (BOX.height / 2 + 3)];
  const wing = (side: number) => `${x2 - 6 * dx + 4 * side * dy},${y2 - 6 * dy + 4 * side * dx}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2 - 5 * dx} y2={y2 - 5 * dy} stroke="currentColor" strokeWidth={1.8} />
      <polygon points={`${x2},${y2} ${wing(1)} ${wing(-1)}`} fill="currentColor" />
      <text
        x={dx === 0 ? x1 + 9 : (x1 + x2) / 2}
        y={dx === 0 ? (y1 + y2) / 2 + 4 : y1 - 9}
        fontSize={12}
        textAnchor={dx === 0 ? "start" : "middle"}
        fill="var(--text-primary)"
        className="tabular-nums"
      >
        {duel(row, answer(row)).odds.join(":")}
      </text>
    </g>
  );
}

/** All eight rows, each with the arrow of its best answer; the two rows of the play framed in their colours. */
export function CircleView({ first, second }: { first: string; second: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const letters = useLetters();
  const frame = (row: string) => (row === first ? hue(FIRST_HUE) : row === second ? hue(SECOND_HUE) : null);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 158`}
      role="img"
      aria-label={t("experiments.threeflips.view.circle")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Object.entries(PLACES).map(([row, [x, y]]) => (
        <g key={row}>
          <Beats row={row} />
          <rect
            x={x - BOX.width / 2}
            y={y - BOX.height / 2}
            width={BOX.width}
            height={BOX.height}
            rx={6}
            fill="none"
            stroke={frame(row) ?? "currentColor"}
            strokeWidth={frame(row) ? 3.5 : 1}
          />
          <text x={x} y={y + 5} fontSize={15} textAnchor="middle" fill="var(--text-primary)" className="font-semibold">
            {letters(row)}
          </text>
        </g>
      ))}
    </svg>
  );
}
