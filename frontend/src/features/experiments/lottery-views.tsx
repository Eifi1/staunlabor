/**
 * The drawings of six numbers and a lucky one: `TicketView`, the slip with the reader's marks and the last draw's balls;
 * `RanksTable`, the eight ranks with their odds and the reader's wins; `WaitChart`, how the chance to have won at least once
 * grows with the years.
 *
 * Apart from `lottery-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `lottery-sections.tsx` the text below it. Odds and chances are the port's (`simulate/lottery.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { atLeast, byThen, DRAWS_A_YEAR, LUCKY, MARKS, odds, POOL, PRIZES_CHF, RANKS } from "./simulate/lottery";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the reader's marks and of the balls drawn. */
const MARK_HUE = 0;
const DRAWN_HUE = 1;

/** The slip: seven fields a row, six rows, and the lucky numbers under a line with their name. */
const SLIP = { width: 336, height: 294, left: 14, top: 8, across: 44, down: 38, across_n: 7 } as const;
const LUCKY_TOP = SLIP.top + 6 * SLIP.down + 14;

/** What is on the slip: the marks, fewer than six while the reader chooses, and the last draw. */
export interface Slip {
  numbers: readonly number[];
  lucky: number | null;
  drawn: readonly number[];
  drawnLucky: number;
}

/** One field of the slip: shaded where marked, ringed where drawn. */
function Field({
  x,
  y,
  number,
  label,
  marked,
  drawn,
  onPress,
}: {
  x: number;
  y: number;
  number: number;
  label: string;
  marked: boolean;
  drawn: boolean;
  onPress?: () => void;
}) {
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress?.();
  };
  const press = onPress && {
    role: "button",
    tabIndex: 0,
    "aria-pressed": marked,
    "aria-label": label,
    className: "cursor-pointer outline-none",
    onClick: onPress,
    onKeyDown: keys,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
  };
  return (
    <g {...press}>
      <rect x={x} y={y} width={SLIP.across} height={SLIP.down} fill="transparent" />
      <rect
        x={x + 3}
        y={y + 2}
        width={SLIP.across - 6}
        height={SLIP.down - 4}
        rx={6}
        fill={marked ? hue(MARK_HUE) : "var(--bg-surface)"}
        fillOpacity={marked ? 0.28 : 1}
        stroke={marked ? hue(MARK_HUE) : "currentColor"}
        strokeWidth={marked ? 2 : 0.8}
        strokeOpacity={marked ? 1 : 0.4}
      />
      {drawn && (
        <circle
          cx={x + SLIP.across / 2}
          cy={y + SLIP.down / 2}
          r={14}
          fill="none"
          stroke={hue(DRAWN_HUE)}
          strokeWidth={3}
        />
      )}
      <text
        x={x + SLIP.across / 2}
        y={y + SLIP.down / 2 + 5}
        fontSize={14}
        fontWeight={marked || drawn ? 700 : 400}
        textAnchor="middle"
        fill={marked || drawn ? "var(--text-primary)" : "currentColor"}
      >
        {number}
      </text>
      {focused && (
        <rect
          x={x + 0.75}
          y={y + 0.75}
          width={SLIP.across - 1.5}
          height={SLIP.down - 1.5}
          rx={7}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

/** The slip: 42 numbers and six lucky ones, to press where the page lets the reader mark them. */
export function TicketView({
  slip,
  onNumber,
  onLucky,
}: {
  slip: Slip;
  onNumber?: (number: number) => void;
  onLucky?: (number: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SLIP.width} ${SLIP.height}`}
      role={onNumber ? "group" : "img"}
      aria-label={t("experiments.lottery.view_ticket")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {Array.from({ length: POOL }, (_, i) => (
        <Field
          key={i}
          x={SLIP.left + (i % SLIP.across_n) * SLIP.across}
          y={SLIP.top + Math.floor(i / SLIP.across_n) * SLIP.down}
          number={i + 1}
          label={t("experiments.lottery.play.number", { number: String(i + 1) })}
          marked={slip.numbers.includes(i + 1)}
          drawn={slip.drawn.includes(i + 1)}
          onPress={onNumber && (() => onNumber(i + 1))}
        />
      ))}
      <line
        x1={SLIP.left}
        x2={SLIP.width - SLIP.left}
        y1={LUCKY_TOP - 7}
        y2={LUCKY_TOP - 7}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <text
        x={SLIP.left + SLIP.across / 2}
        y={LUCKY_TOP + SLIP.down / 2 + 7}
        fontSize={20}
        textAnchor="middle"
        className="fill-current"
      >
        ★
      </text>
      {Array.from({ length: LUCKY }, (_, i) => (
        <Field
          key={i}
          x={SLIP.left + (i + 1) * SLIP.across}
          y={LUCKY_TOP}
          number={i + 1}
          label={t("experiments.lottery.play.lucky", { number: String(i + 1) })}
          marked={slip.lucky === i + 1}
          drawn={slip.drawnLucky === i + 1}
          onPress={onLucky && (() => onLucky(i + 1))}
        />
      ))}
    </svg>
  );
}

const ODDS = odds();

/** The eight ranks: what must be right, one tip in how many has it, what it brings, and how often the reader's tip had it. */
export function RanksTable({ hits }: { hits: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const r = (key: string) => t(`experiments.lottery.ranks.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <thead>
            <tr className="border-b border-subtle align-bottom">
              <th className="py-1 pr-2 text-left font-medium">{r("right")}</th>
              <th className="py-1 pr-2 font-medium">{r("one_in")}</th>
              <th className="py-1 pr-2 font-medium">{r("prize")}</th>
              <th className="py-1 font-medium">{r("yours")}</th>
            </tr>
          </thead>
          <tbody>
            {RANKS.map(([right, lucky], i) => (
              <tr key={i} className={hits[i] > 0 ? "font-semibold text-primary" : "text-muted"}>
                <td className="py-0.5 pr-2 text-left">{lucky ? `${right} + ★` : right}</td>
                <td className="py-0.5 pr-2">{n(ODDS[i])}</td>
                <td className="py-0.5 pr-2">{i === 0 ? r("jackpot") : n(PRIZES_CHF[i])}</td>
                <td className="py-0.5">{n(hits[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="text-center text-caption text-muted">{r("caption")}</figcaption>
    </figure>
  );
}

/** The chart: years from a tenth to ten million on a scale of powers of ten, the chance upwards. */
const CHART = { width: 340, height: 230, left: 40, right: 326, top: 14, bottom: 184 } as const;
const DECADES = { from: -1, to: 7 } as const;
const YEAR_TICKS = [1, 100, 10_000, 1_000_000];
const SHARES = [0, 0.5, 1];
/** A life of playing, as the text has it. */
const LIFETIME = 60;
const HALF = Math.LN2;

const chartX = (years: number) =>
  CHART.left + ((Math.log10(years) - DECADES.from) / (DECADES.to - DECADES.from)) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.bottom - share * (CHART.bottom - CHART.top);

/** The curves: three, four, five and six right at least, and the jackpot. */
const CURVES = [
  ...Array.from({ length: MARKS - 2 }, (_, i) => ({ name: String(i + 3), oneIn: atLeast(i + 3), jackpot: false })),
  { name: "6 + ★", oneIn: ODDS[0], jackpot: true },
].map((curve, hue) => {
  const points = Array.from({ length: 161 }, (_, i) => {
    const years = 10 ** (DECADES.from + (i / 160) * (DECADES.to - DECADES.from));
    return `${chartX(years).toFixed(1)},${chartY(byThen(curve.oneIn, years * DRAWS_A_YEAR)).toFixed(1)}`;
  });
  return { ...curve, hue, points: points.join(" "), half: chartX((HALF * curve.oneIn) / DRAWS_A_YEAR) };
});

/** How long one tip must play: for each number of right ones, the chance to have had them at least once by then. */
export function WaitChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.lottery.wait.${key}`, o);
  const life = chartX(LIFETIME);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lottery.view_wait")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {SHARES.map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={chartY(share)}
            y2={chartY(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 0.8 : 0.25}
          />
          <text x={CHART.left - 5} y={chartY(share) + 4} fontSize={10.5} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
      {YEAR_TICKS.map((years) => (
        <g key={years}>
          <line
            x1={chartX(years)}
            x2={chartX(years)}
            y1={CHART.bottom}
            y2={CHART.bottom + 4}
            stroke="currentColor"
            strokeOpacity={0.8}
          />
          <text x={chartX(years)} y={CHART.bottom + 16} fontSize={10.5} textAnchor="middle" className="fill-current">
            {formatNumber(years, 0, locale)}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis")}
      </text>
      <line
        x1={life}
        x2={life}
        y1={CHART.top}
        y2={CHART.bottom}
        stroke="var(--text-primary)"
        strokeDasharray="4 3"
        strokeWidth={1.2}
      />
      {CURVES.map((curve) => (
        <g key={curve.name}>
          <polyline
            points={curve.points}
            fill="none"
            stroke={hue(curve.hue)}
            strokeWidth={curve.jackpot ? 3 : 2}
            strokeLinejoin="round"
          />
          <text
            x={curve.half + (curve.jackpot ? 7 : -6)}
            y={chartY(0.5) + (curve.jackpot ? 14 : -5)}
            fontSize={12}
            fontWeight={700}
            textAnchor={curve.jackpot ? "start" : "end"}
            fill="var(--text-primary)"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {curve.name}
          </text>
        </g>
      ))}
    </svg>
  );
}
