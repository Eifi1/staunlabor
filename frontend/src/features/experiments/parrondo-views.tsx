/**
 * The drawings of two losing games that win: `CrowdView` (the players over
 * their capital, the capitals where game B tosses its bad coin marked, and the
 * remainders by three), `MeanChart` (the mean capital over the rounds) and
 * `TrickView` (how often game B tosses its bad coin, pattern by pattern).
 *
 * Apart from `parrondo-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `parrondo-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/parrondo.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MODULUS,
  PATTERNS,
  badShare,
  breakEven,
  course,
  crowdStats,
  rate,
  type CrowdState,
  type Games,
  type Pattern,
  type Shares,
} from "./simulate/parrondo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The chart hues: green where B tosses its good coin, red where its bad one; the pattern's blue,
 *  the crowd's purple, A alone ochre and B alone magenta. */
const GOOD_HUE = 0;
const BAD_HUE = 4;
const PATTERN_HUE = 2;
const CROWD_HUE = 1;
const A_HUE = 3;
const B_HUE = 6;

/** The crowd's drawing in its own units: the bars' span, their foot and top, the remainders' panel. */
const SCENE = { width: 400, height: 250, left: 16, right: 300, foot: 200, top: 46, panel: 318, panelRight: 390 };

const remainderOf = (c: number) => ((c % MODULUS) + MODULUS) % MODULUS;

/** The capitals the bars span: about three spreads either side of the expected mean, from and to multiples of three. */
function spanOf(round: number, expected: number): [number, number] {
  const half = Math.max(12, MODULUS * Math.ceil(Math.sqrt(Math.max(round, 1))));
  const middle = MODULUS * Math.round(expected / MODULUS);
  return [middle - half, middle + half];
}

/** How many players stand at each capital from `low` to `high`, those beyond counted at the ends. */
function countsOf(capitals: number[], low: number, high: number): number[] {
  const counts = new Array<number>(high - low + 1).fill(0);
  for (const c of capitals) counts[Math.min(high, Math.max(low, c)) - low] += 1;
  return counts;
}

/**
 * The players over their capital, a bar for each: red where the capital is a
 * multiple of three (game B tosses its bad coin there), green elsewhere; the
 * start at naught, the crowd's mean (solid) and the mean expected (dashed).
 * Beside it the players' shares at the remainders 0, 1 and 2 against the
 * chances expected (a tick) and a third (dashed). Above: the round and the game.
 */
export function CrowdView({
  crowd,
  expected,
  shares,
  rounds,
  game,
}: {
  crowd: CrowdState;
  expected: number;
  shares: Shares;
  rounds: number;
  game: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.parrondo.scene.${key}`, o);
  const [low, high] = spanOf(crowd.round, expected);
  const counts = countsOf(crowd.capitals, low, high);
  const most = Math.max(1, ...counts);
  const width = (SCENE.right - SCENE.left) / counts.length;
  const x = (c: number) => SCENE.left + (c - low + 0.5) * width;
  const { mean, remainders } = crowdStats(crowd);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.parrondo.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={20} fontSize={13} className="fill-current">
        {p("round", { n: formatNumber(crowd.round, 0, locale), of: formatNumber(rounds, 0, locale) })}
      </text>
      <text x={SCENE.right} y={20} fontSize={13} textAnchor="end" fontWeight={600} className="fill-current">
        {crowd.round < rounds ? p(`next_${game}`) : p("done")}
      </text>
      {counts.map((n, i) =>
        n === 0 ? null : (
          <rect
            key={low + i}
            x={SCENE.left + i * width + 0.3}
            y={SCENE.foot - (n / most) * (SCENE.foot - SCENE.top)}
            width={Math.max(0.6, width - 0.6)}
            height={(n / most) * (SCENE.foot - SCENE.top)}
            fill={hue(remainderOf(low + i) === 0 ? BAD_HUE : GOOD_HUE)}
          />
        ),
      )}
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      {Array.from({ length: counts.length }, (_, i) => low + i)
        .filter((c) => remainderOf(c) === 0)
        .map((c) => (
          <line key={c} x1={x(c)} y1={SCENE.foot} x2={x(c)} y2={SCENE.foot + 5} stroke={hue(BAD_HUE)} />
        ))}
      {[low, 0, high].map((c) => (
        <text key={c} x={x(c)} y={SCENE.foot + 18} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text
        x={(SCENE.left + SCENE.right) / 2}
        y={SCENE.foot + 36}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {p("capital")}
      </text>
      <line x1={x(0)} y1={SCENE.top - 8} x2={x(0)} y2={SCENE.foot} stroke="currentColor" strokeDasharray="2 3" />
      <line
        x1={x(expected)}
        y1={SCENE.top - 8}
        x2={x(expected)}
        y2={SCENE.foot}
        stroke={hue(PATTERN_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <line x1={x(mean)} y1={SCENE.top - 8} x2={x(mean)} y2={SCENE.foot} stroke={hue(CROWD_HUE)} strokeWidth={2} />
      <RemainderPanel here={remainders} expected={shares} />
    </svg>
  );
}

/** The players' shares at the remainders 0, 1, 2 (bars, the first red), the chances expected (ticks), a third (dashed). */
function RemainderPanel({ here, expected }: { here: Shares; expected: Shares }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const column = (SCENE.panelRight - SCENE.panel) / 3;
  const y = (share: number) => SCENE.foot - share * (SCENE.foot - SCENE.top);
  return (
    <g>
      <text
        x={(SCENE.panel + SCENE.panelRight) / 2}
        y={SCENE.top - 12}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.parrondo.scene.remainder")}
      </text>
      {here.map((share, r) => (
        <g key={r}>
          <rect
            x={SCENE.panel + r * column + 3}
            y={y(share)}
            width={column - 6}
            height={share * (SCENE.foot - SCENE.top)}
            fill={hue(r === 0 ? BAD_HUE : GOOD_HUE)}
            fillOpacity={0.75}
          />
          <line
            x1={SCENE.panel + r * column + 1}
            y1={y(expected[r])}
            x2={SCENE.panel + (r + 1) * column - 1}
            y2={y(expected[r])}
            stroke={hue(PATTERN_HUE)}
            strokeWidth={2.5}
          />
          <text
            x={SCENE.panel + (r + 0.5) * column}
            y={SCENE.foot + 18}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >
            {r}
          </text>
        </g>
      ))}
      <line x1={SCENE.panel} y1={SCENE.foot} x2={SCENE.panelRight} y2={SCENE.foot} stroke="currentColor" />
      <line
        x1={SCENE.panel}
        y1={y(1 / 3)}
        x2={SCENE.panelRight}
        y2={y(1 / 3)}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
    </g>
  );
}

/** A pattern as the drawings write it: its letters, or the word for the random one. */
const patternName = (pattern: Pattern, random: string) => (pattern === "random" ? random : pattern);

/** The chart's frame, in its own units. */
const CHART = { width: 400, height: 220, left: 40, right: 360, base: 184, top: 16 };

/** Round ticks for a span of `span`: 1, 2 or 5 times a power of ten, about five of them. */
function tickStep(span: number): number {
  const raw = Math.max(span, 1e-9) / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** A polyline's points for `values` over the rounds 0, 1, …, thinned to at most 400. */
function pathOf(values: number[], x: (n: number) => number, y: (v: number) => number): string {
  const stride = Math.max(1, Math.ceil(values.length / 400));
  const kept = values.filter((_, n) => n % stride === 0 || n === values.length - 1);
  return kept.map((v, i) => `${x(Math.min(i * stride, values.length - 1)).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
}

/**
 * The mean capital over the rounds from naught: expected for the pattern
 * (blue), for A alone and B alone (dashed), and the crowd's so far (purple),
 * the round now as a dot; each line named at its end.
 */
export function MeanChart({ games, rounds, crowdMeans }: { games: Games; rounds: number; crowdMeans: number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.parrondo.chart.${key}`);
  const lines = [
    { key: "pattern", values: course(games, rounds).means, color: hue(PATTERN_HUE), dash: undefined },
    { key: "a", values: course({ ...games, pattern: "A" }, rounds).means, color: hue(A_HUE), dash: "5 3" },
    { key: "b", values: course({ ...games, pattern: "B" }, rounds).means, color: hue(B_HUE), dash: "5 3" },
  ];
  const all = [...lines.flatMap((l) => l.values), ...crowdMeans];
  const step = tickStep(Math.max(...all) - Math.min(...all));
  const lowest = Math.floor(Math.min(...all) / step) * step;
  const highest = Math.ceil(Math.max(...all) / step) * step;
  const x = (n: number) => CHART.left + (n / Math.max(rounds, 1)) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - ((v - lowest) / Math.max(highest - lowest, 1e-9)) * (CHART.base - CHART.top);
  const ticks = Array.from({ length: Math.round((highest - lowest) / step) + 1 }, (_, i) => lowest + i * step);
  const now = crowdMeans.length - 1;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.parrondo.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 0.8 : 0.15}
          />
          <text x={CHART.left - 4} y={y(v) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, step < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 18} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(rounds, 0, locale)} ${c("rounds")}`}
      </text>
      <text x={CHART.left} y={CHART.base + 18} fontSize={10} className="fill-current">
        {c("axis")}
      </text>
      {lines.map((l) => (
        <g key={l.key}>
          <polyline
            points={pathOf(l.values, x, y)}
            fill="none"
            stroke={l.color}
            strokeWidth={2}
            strokeDasharray={l.dash}
          />
          <text x={CHART.right + 4} y={y(l.values[l.values.length - 1]) + 4} fontSize={10} fill={l.color}>
            {l.key === "pattern" ? patternName(games.pattern, c("random")) : c(l.key)}
          </text>
        </g>
      ))}
      <polyline points={pathOf(crowdMeans, x, y)} fill="none" stroke={hue(CROWD_HUE)} strokeWidth={1.2} />
      <circle cx={x(now)} cy={y(crowdMeans[now])} r={3.5} fill={hue(CROWD_HUE)} />
    </svg>
  );
}

/** The trick's frame, in its own units: the labels' column, the share axis, a row's height. */
const TRICK = { width: 400, left: 92, right: 300, row: 24, top: 30 };

/**
 * How often game B tosses its bad coin in the long run, pattern by pattern, at
 * the page's ε: a dot on a line of shares, red past the share at which B's
 * tosses break even (dashed), green under it; at the right the long-run gain
 * per round, which is positive only where the dot is far enough left.
 */
export function TrickView({ epsilon }: { epsilon: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = PATTERNS.filter((p) => p !== "A").map((pattern: Pattern) => {
    const g: Games = { epsilon, pattern };
    return { pattern, bad: badShare(g) ?? 0, gain: rate(g) };
  });
  const even = breakEven(epsilon);
  const shares = [...rows.map((r) => r.bad), even];
  const low = Math.floor(Math.min(...shares) * 50) / 50;
  const high = Math.ceil(Math.max(...shares) * 50) / 50;
  const x = (s: number) => TRICK.left + ((s - low) / (high - low)) * (TRICK.right - TRICK.left);
  const height = TRICK.top + rows.length * TRICK.row + 26;
  const pct = (s: number, digits: number) => `${formatNumber(100 * s, digits, locale)} %`;
  const random = t("experiments.parrondo.chart.random");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${height}`}
      role="img"
      aria-label={t("experiments.parrondo.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={x(even)} y={18} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.parrondo.trick.even", { share: pct(even, 1) })}
      </text>
      <text x={TRICK.width - 8} y={18} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.parrondo.trick.gain")}
      </text>
      <line x1={x(even)} y1={TRICK.top - 6} x2={x(even)} y2={height - 22} stroke="currentColor" strokeDasharray="4 3" />
      {rows.map((r, i) => {
        const cy = TRICK.top + (i + 0.5) * TRICK.row;
        const color = hue(r.bad > even ? BAD_HUE : GOOD_HUE);
        return (
          <g key={r.pattern}>
            <text x={TRICK.left - 8} y={cy + 4} fontSize={11} textAnchor="end" className="fill-current">
              {patternName(r.pattern, random)}
            </text>
            <line x1={TRICK.left} y1={cy} x2={TRICK.right} y2={cy} stroke="currentColor" strokeOpacity={0.15} />
            <circle cx={x(r.bad)} cy={cy} r={5} fill={color} />
            <text
              x={TRICK.width - 8}
              y={cy + 4}
              fontSize={11}
              textAnchor="end"
              fill={hue(r.gain > 0 ? GOOD_HUE : BAD_HUE)}
            >
              {`${r.gain > 0 ? "+" : ""}${formatNumber(r.gain, 4, locale)}`}
            </text>
          </g>
        );
      })}
      {[low, high].map((s) => (
        <text key={s} x={x(s)} y={height - 8} fontSize={10} textAnchor="middle" className="fill-current">
          {pct(s, 0)}
        </text>
      ))}
    </svg>
  );
}
