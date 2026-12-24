/**
 * The drawings of who sorts faster?'s page: `RaceView`, `TrickView`.
 *
 * Apart from `sorting-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the race, `sorting-sections.tsx`
 * the text below it, `sorting-many.tsx` the card of many cards, and this file
 * the drawings. Each view's own comment says what it shows. Every number drawn
 * is the port's (`simulate/sorting.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { METHODS, MOST_MANY, type Method } from "./simulate/sorting";
import { STAGE, VIEW_FRAME } from "./stage";

/** Each method's hue, in `METHODS`' order. */
const HUES: Record<Method, number> = { bubble: 1, insertion: 2, merge: 3, quick: 4 };

/** The race's frame in its own units: two lanes a row, two rows. */
const RACE = { width: 560, pad: 6, gap: 10, head: 22, bars: 92, foot: 6 };
const LANE_W = (RACE.width - 2 * RACE.pad - RACE.gap) / 2;
const LANE_H = RACE.head + RACE.bars + RACE.foot;
const RACE_H = 2 * RACE.pad + 2 * LANE_H + RACE.gap;

/** One method's lane: its deck now, the two cards it compared last, its questions so far. */
export interface Lane {
  method: Method;
  cards: readonly number[];
  pair: readonly [number, number] | null;
  asked: number;
  done: boolean;
}

/** A lane's bars, as tall as their cards, the pair just compared in the method's hue. */
function LaneView({ lane, x, y }: { lane: Lane; x: number; y: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = lane.cards.length;
  const step = LANE_W / n;
  const gap = n > 40 ? 0 : Math.min(2, step * 0.15);
  const color = hue(HUES[lane.method]);
  // The count alone, ✓ once done: a method's name in Hungarian is twenty letters.
  const said = `${formatNumber(lane.asked, 0, locale)}${lane.done ? " ✓" : ""}`;
  return (
    <g>
      <rect x={x} y={y} width={LANE_W} height={LANE_H} rx={6} fill="currentColor" fillOpacity={0.04} />
      <text x={x + 6} y={y + 15} fontSize={14} fontWeight={600} fill={color}>
        {t(`experiments.sorting.methods.${lane.method}`)}
      </text>
      <text x={x + LANE_W - 6} y={y + 15} fontSize={13} textAnchor="end" className="fill-current">
        {said}
      </text>
      {lane.cards.map((card, i) => {
        const h = (card / n) * RACE.bars;
        const lit = lane.pair !== null && (card === lane.pair[0] || card === lane.pair[1]);
        return (
          <rect
            key={card}
            x={x + i * step + gap / 2}
            y={y + RACE.head + RACE.bars - h}
            width={Math.max(0.5, step - gap)}
            height={h}
            fill={lit || lane.done ? color : "currentColor"}
            fillOpacity={lit ? 1 : lane.done ? 0.55 : 0.35}
          />
        );
      })}
    </g>
  );
}

/**
 * The race: the four methods on the same deck, two lanes a row, each card a
 * bar as tall as its number; a step is one question in every lane at once, the
 * two cards compared last in the method's hue, and a lane done turns its hue.
 */
export function RaceView({ lanes }: { lanes: readonly Lane[] }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${RACE.width} ${RACE_H}`}
      role="img"
      aria-label={t("experiments.sorting.view_race")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lanes.map((lane, i) => (
        <LaneView
          key={lane.method}
          lane={lane}
          x={RACE.pad + (i % 2) * (LANE_W + RACE.gap)}
          y={RACE.pad + Math.floor(i / 2) * (LANE_H + RACE.gap)}
        />
      ))}
    </svg>
  );
}

/** The trick chart's frame in its own units, its cards from 2 to a billion on a log scale. */
const CHART = { width: 320, height: 190, left: 30, right: 308, base: 158, top: 14, most: 9 };
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** `10ᵖ` with the power raised, for a whole `p` of naught or more. */
export const powerOfTen = (p: number) => `10${[...String(p)].map((d) => SUPERSCRIPTS[Number(d)]).join("")}`;

/** The cards the trick's curves are drawn at: some eight a decade from 2 to a billion. */
const FIRST = Math.log10(2);
export const TRICK_CARDS = Array.from({ length: 70 }, (_, k) =>
  Math.min(MOST_MANY, Math.round(10 ** (FIRST + (k * (CHART.most - FIRST)) / 69))),
);

/**
 * How much of a bit each question tells on average, `log₂ n!` over the mean
 * questions, against the cards from 2 to a billion: one curve a method, the
 * whole bit dashed at the top. `bits[m][k]` is method `m` at `TRICK_CARDS[k]`.
 */
export function TrickView({ bits }: { bits: readonly (readonly number[])[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (n: number) => CHART.left + (Math.log10(n) / CHART.most) * (CHART.right - CHART.left);
  const y = (b: number) => CHART.base - b * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sorting.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke="currentColor" strokeDasharray="4 3" />
      {[0, 0.5, 1].map((b) => (
        <text key={b} x={CHART.left - 4} y={y(b) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(b, b === 0.5 ? 1 : 0, locale)}
        </text>
      ))}
      {[1, 3, 6, 9].map((p) => (
        <text key={p} x={x(10 ** p)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {p === 1 ? "10" : powerOfTen(p)}
        </text>
      ))}
      {METHODS.map((m, i) => (
        <polyline
          key={m}
          points={TRICK_CARDS.map((n, k) => `${x(n).toFixed(1)},${y(bits[i][k]).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(HUES[m])}
          strokeWidth={2}
        />
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.sorting.trick.axis_cards")}
      </text>
      <text x={4} y={9} fontSize={9} className="fill-current">
        {t("experiments.sorting.trick.axis_bits")}
      </text>
    </svg>
  );
}

/** The methods' hues as a row of names under a chart. */
export function MethodKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {METHODS.map((m) => (
        <li key={m} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2 w-4 rounded-sm" style={{ background: hue(HUES[m]) }} />
          {t(`experiments.sorting.methods.${m}`)}
        </li>
      ))}
    </ul>
  );
}
