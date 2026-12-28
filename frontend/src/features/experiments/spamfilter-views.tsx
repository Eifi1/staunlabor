/**
 * The drawings of the page on spam: `BalanceView`, `AllMailView`.
 *
 * Apart from `spamfilter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `spamfilter-sections.tsx` the text below it. Every number drawn is the port's (`simulate/spamfilter.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { has, REACH, WORDS, type FilterFigures, type Setup } from "./simulate/spamfilter";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { good: 0, spam: 2 } as const;

/** The chance of spam as the page writes it, %: a second decimal only where one would read as the limit or as 100. */
export function chanceText(shown: FilterFigures, limit_pct: number, locale: string): string {
  const percent = 100 * shown.chance;
  const close = shown.total !== 0 && (Math.abs(percent - limit_pct) < 0.06 || percent > 99.9);
  return formatNumber(percent, close ? 2 : 1, locale);
}

/** The view, the balance above, and the words' rows below it. */
const VIEW = { width: 340, height: 302 };
const BEAM = { x: 210, y: 14, half: 75, rod: 42, pan: 18, block: 24 };
/** Degrees a unit of weight, the stop, and the height a unit has on a pan. */
const TILT = { each: 2.5, stop: 15, pile: 3.2 };
const ROWS = { head: 104, top: 112, row: 15, bar: 10, unit: 12.5, label: 8, factor: 130 };
const SUM_Y = ROWS.top + WORDS.length * ROWS.row + 6;

/** One pan on its rod, the weights of its words piled on it. */
function Pan({ x, y, pile, colour }: { x: number; y: number; pile: readonly number[]; colour: string }) {
  const floor = y + BEAM.rod;
  const tops = pile.map((_, i) => pile.slice(0, i + 1).reduce((sum, w) => sum + w * TILT.pile, 0));
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={floor} stroke="currentColor" strokeWidth={1.2} />
      {pile.map((w, i) => (
        <rect
          key={i}
          x={x - BEAM.block / 2}
          y={floor - tops[i]}
          width={BEAM.block}
          height={w * TILT.pile}
          fill={colour}
          stroke="var(--bg-surface-2)"
          strokeWidth={0.6}
        />
      ))}
      <line
        x1={x - BEAM.pan}
        y1={floor}
        x2={x + BEAM.pan}
        y2={floor}
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The balance: good mail's words on the left pan, spam's on the right, the beam tilted by the sum. */
function Balance({ mail, shown }: { mail: number; shown: FilterFigures }) {
  const hue = useChartHue();
  const there = shown.weights.filter((_, i) => has(mail, i));
  const tilt = (Math.min(TILT.stop, Math.max(-TILT.stop, shown.total * TILT.each)) * Math.PI) / 180;
  const [dx, dy] = [BEAM.half * Math.cos(tilt), BEAM.half * Math.sin(tilt)];
  const left = { x: BEAM.x - dx, y: BEAM.y + 6 - dy };
  const right = { x: BEAM.x + dx, y: BEAM.y + 6 + dy };
  return (
    <g>
      <path
        d={`M${BEAM.x},${BEAM.y + 6} V${ROWS.head - 14} M${BEAM.x - 16},${ROWS.head - 14} h32`}
        stroke="currentColor"
        strokeWidth={2.4}
        strokeOpacity={0.5}
      />
      <Pan {...left} pile={there.filter((w) => w < 0).map((w) => -w)} colour={hue(HUE.good)} />
      <Pan {...right} pile={there.filter((w) => w > 0)} colour={hue(HUE.spam)} />
      <line {...{ x1: left.x, y1: left.y, x2: right.x, y2: right.y }} stroke="currentColor" strokeWidth={3} />
      <circle cx={BEAM.x} cy={BEAM.y + 6} r={4} className="fill-current" />
    </g>
  );
}

/** A bar from the middle line: to the right for spam, to the left for good mail. */
function WeightBar({ y, weight, there }: { y: number; weight: number; there: boolean }) {
  const hue = useChartHue();
  const colour = hue(weight > 0 ? HUE.spam : HUE.good);
  return (
    <rect
      x={BEAM.x + Math.min(0, weight) * ROWS.unit}
      y={y}
      width={Math.abs(weight) * ROWS.unit}
      height={ROWS.bar}
      fill={there ? colour : "none"}
      stroke={colour}
      strokeOpacity={there ? 1 : 0.6}
    />
  );
}

/** Every word the filter knows with its weight, those of the mail filled, and their sum against the limit. */
function WordRows({ mail, shown, limit_pct }: { mail: number; shown: FilterFigures; limit_pct: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.spamfilter.view.${key}`, o);
  const limitX = BEAM.x + shown.limit * ROWS.unit;
  return (
    <g fontSize={10.5} className="fill-current">
      <text x={BEAM.x - 6} y={ROWS.head} textAnchor="end">
        {v("good")}
      </text>
      <text x={BEAM.x + 6} y={ROWS.head}>
        {v("spam")}
      </text>
      {WORDS.map((word, i) => {
        const y = ROWS.top + i * ROWS.row;
        const there = has(mail, i);
        const factor = Math.exp(shown.weights[i]);
        return (
          <g key={word}>
            <text x={ROWS.label} y={y + 9} fillOpacity={there ? 1 : 0.6}>
              {t(`experiments.spamfilter.words.${word}`)}
            </text>
            <text x={ROWS.factor} y={y + 9} textAnchor="end" fillOpacity={there ? 1 : 0.6}>
              {`× ${formatNumber(factor, factor >= 10 ? 1 : 2, locale)}`}
            </text>
            <WeightBar y={y} weight={shown.weights[i]} there={there} />
          </g>
        );
      })}
      <line
        x1={ROWS.label}
        x2={VIEW.width - 8}
        y1={SUM_Y - 4}
        y2={SUM_Y - 4}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <text x={ROWS.label} y={SUM_Y + 9} fontWeight={600}>
        {v("sum")}
      </text>
      <WeightBar y={SUM_Y} weight={shown.total} there />
      <line x1={BEAM.x} x2={BEAM.x} y1={ROWS.top - 3} y2={SUM_Y + ROWS.bar + 3} stroke="currentColor" />
      <line
        x1={limitX}
        x2={limitX}
        y1={SUM_Y - 4}
        y2={SUM_Y + ROWS.bar + 5}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="3 2"
      />
      <text x={limitX} y={SUM_Y + ROWS.bar + 17} textAnchor="middle">
        {v("limit", { limit: formatNumber(limit_pct, 0, locale) })}
      </text>
    </g>
  );
}

/** The mail on the balance, the folder it goes to, and what each word weighs. */
export function BalanceView({ setup, shown }: { setup: Setup; shown: FilterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.spamfilter.view.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.spamfilter.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={11.5} fontWeight={600} className="fill-current">
        {v(shown.spam ? "spam_folder" : "inbox")}
      </text>
      <text x={8} y={34} fontSize={10.5} className="fill-current">
        {v("chance", { chance: chanceText(shown, setup.limit_pct, locale) })}
      </text>
      <Balance mail={setup.mail} shown={shown} />
      <WordRows mail={setup.mail} shown={shown} limit_pct={setup.limit_pct} />
    </svg>
  );
}

const ALL = { width: 340, height: 196, middle: 175, unit: 17, axis: 76, top: 22, foot: 154, percent: 2.2 };
const TICKS = [-6, -3, 0, 3, 6] as const;

/** All mails the mailbox can get, by their sums: spam above the line, good mail below it, and the limit across both. */
export function AllMailView({ shown }: { shown: FilterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = (key: string) => t(`experiments.spamfilter.all.${key}`);
  const x = (sum: number) => ALL.middle + sum * ALL.unit;
  const bar = (part: number) => 100 * part * ALL.percent;
  return (
    <svg
      viewBox={`0 0 ${ALL.width} ${ALL.height}`}
      role="img"
      aria-label={t("experiments.spamfilter.view_all")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.spam_bars.map((part, i) => (
        <g key={i} fillOpacity={0.75}>
          <rect
            x={x(i - REACH) + 1}
            y={ALL.axis - bar(part)}
            width={ALL.unit - 2}
            height={bar(part)}
            fill={hue(HUE.spam)}
          />
          <rect
            x={x(i - REACH) + 1}
            y={ALL.axis}
            width={ALL.unit - 2}
            height={bar(shown.good_bars[i])}
            fill={hue(HUE.good)}
          />
        </g>
      ))}
      <line x1={x(-REACH)} x2={x(REACH)} y1={ALL.axis} y2={ALL.axis} stroke="currentColor" />
      <line
        x1={x(shown.limit)}
        x2={x(shown.limit)}
        y1={8}
        y2={ALL.foot}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <circle
        cx={x(Math.min(REACH, Math.max(-REACH, shown.total)))}
        cy={ALL.axis}
        r={4.5}
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <g fontSize={10.5} className="fill-current">
        <text x={x(shown.limit) - 6} y={16} textAnchor="end">
          {a("arrives")}
        </text>
        <text x={x(shown.limit) + 6} y={16}>
          {a("sorted_out")}
        </text>
        <text x={8} y={ALL.axis - 8}>
          {t("experiments.spamfilter.view.spam")}
        </text>
        <text x={8} y={ALL.axis + 28}>
          {t("experiments.spamfilter.view.good")}
        </text>
        {TICKS.map((tick) => (
          <text key={tick} x={x(tick)} y={ALL.foot + 15} textAnchor="middle">
            {formatNumber(tick, 0, locale)}
          </text>
        ))}
        <text x={ALL.middle} y={ALL.foot + 32} textAnchor="middle">
          {a("axis")}
        </text>
      </g>
    </svg>
  );
}
