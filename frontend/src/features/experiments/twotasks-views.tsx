/**
 * The drawings of the page about two things at once: `RunView` (the digit in its four places and the three heaps of times),
 * `StagesView` and `WaitView` (the model's two cards in time, and the second answer over the delay), `MeasuredView` (what was measured
 * in the laboratory).
 *
 * Apart from `twotasks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/twotasks.ts`) or the visitor's own answer.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { median } from "./simulate/stroop";
import {
  ALONE_MS,
  CHANGED_MS,
  STAYED_MS,
  published,
  secondMs,
  type Answer,
  type Kind,
  type Pair,
  type TwotasksFigures,
} from "./simulate/twotasks";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three kinds of card in the order of the lanes and bars, and their hues. */
const KINDS: readonly Kind[] = ["alone", "same", "new"];
const HUES: Record<Kind, number> = { alone: 2, same: 5, new: 4 };
/** The two questions' names in the catalogue, in the engine's order. */
export const QUESTIONS = ["size", "parity"] as const;

/** The run's drawing in its own units: the four places, the lanes' feet and the axis. */
const RUN = { width: 400, height: 302, cellW: 74, cellH: 50, gridY: 24, left: 112, right: 388 } as const;
const FEET: Record<Kind, number> = { alone: 192, same: 230, new: 268 };
const STACK = 24;
const BIN_MS = 50;
const AXIS_MS = { least: 2000, most: 5000 } as const;

/** One heap: its times stacked in bins, wrong answers as open rings, the middle time of the right ones as a line. */
function Lane({ kind, answers, most }: { kind: Kind; answers: Answer[]; most: number }) {
  const { t } = useTranslation();
  const colour = useChartHue()(HUES[kind]);
  const foot = FEET[kind];
  const x = (ms: number) => RUN.left + (Math.min(ms, most) / most) * (RUN.right - RUN.left);
  const bins = new Map<number, Answer[]>();
  for (const answer of answers) {
    const bin = Math.min(Math.floor(answer.ms / BIN_MS), most / BIN_MS - 1);
    bins.set(bin, [...(bins.get(bin) ?? []), answer]);
  }
  const right = answers.filter((a) => a.right).map((a) => a.ms);
  return (
    <g>
      <text x={6} y={foot - 4} fontSize={12} className="fill-current">
        {t(`experiments.twotasks.kinds.${kind}`)}
      </text>
      <line x1={RUN.left} y1={foot} x2={RUN.right} y2={foot} stroke="currentColor" strokeOpacity={0.6} />
      {[...bins].map(([bin, stack]) => {
        const step = Math.min(6.5, STACK / Math.max(1, stack.length - 1));
        return stack.map((answer, k) => (
          <circle
            key={`${bin}-${k}`}
            cx={x((bin + 0.5) * BIN_MS)}
            cy={foot - 4 - k * step}
            r={3}
            fill={answer.right ? colour : "none"}
            stroke={colour}
            strokeWidth={1.2}
          />
        ));
      })}
      {right.length > 0 && (
        <line
          data-testid="middle"
          x1={x(median(right))}
          y1={foot + 3}
          x2={x(median(right))}
          y2={foot - STACK - 6}
          stroke="currentColor"
          strokeWidth={1.6}
        />
      )}
    </g>
  );
}

/** The three heaps on one axis of seconds. */
function Heaps({ answers }: { answers: Answer[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const longest = Math.max(0, ...answers.map((a) => a.ms));
  const most = Math.min(AXIS_MS.most, Math.max(AXIS_MS.least, Math.ceil(longest / 1000) * 1000));
  const step = most > 2000 ? 1000 : 500;
  const ticks = Array.from({ length: most / step + 1 }, (_, k) => k * step);
  const x = (ms: number) => RUN.left + (ms / most) * (RUN.right - RUN.left);
  return (
    <g>
      {KINDS.map((kind) => (
        <Lane key={kind} kind={kind} answers={answers.filter((a) => a.kind === kind)} most={most} />
      ))}
      {ticks.map((ms) => (
        <text key={ms} x={x(ms)} y={283} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(ms / 1000, step < 1000 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={RUN.right} y={297} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.twotasks.chart.answer")}
      </text>
    </g>
  );
}

/** The middle of place `k` on its way round: top left, top right, bottom right, bottom left. */
function placeAt(k: number): { x: number; y: number } {
  const right = k % 4 === 1 || k % 4 === 2;
  const bottom = k % 4 >= 2;
  return {
    x: RUN.width / 2 + (right ? 0.5 : -0.5) * RUN.cellW,
    y: RUN.gridY + (bottom ? 1.5 : 0.5) * RUN.cellH,
  };
}

/**
 * The run: four places round which the digit goes, each row with its question; under them the heaps of times, or while a run is on
 * only how far it is, so that they do not distract. Between two cards the last place shows whether its answer was right.
 */
export function RunView({
  rows,
  place,
  digit,
  mark,
  answers,
  progress,
}: {
  /** The upper and the lower row's question. */
  rows: readonly [number, number];
  /** Which place the digit, or the last answer's sign, stands in. */
  place: number;
  digit: number | null;
  mark: "right" | "wrong" | null;
  answers: Answer[];
  /** While a run is on: which card or round it is at, in words. */
  progress: string | null;
}) {
  const { t } = useTranslation();
  const at = placeAt(place);
  const foot = RUN.gridY + 2 * RUN.cellH;
  const question = (row: 0 | 1) => t(`experiments.twotasks.questions.${QUESTIONS[rows[row]]}`);
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.twotasks.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={RUN.width / 2} y={RUN.gridY - 8} fontSize={13} textAnchor="middle" className="fill-current">
        {question(0)}
      </text>
      <text x={RUN.width / 2} y={foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
        {question(1)}
      </text>
      {[0, 1, 2, 3].map((k) => {
        const middle = placeAt(k);
        return (
          <rect
            key={k}
            x={middle.x - RUN.cellW / 2}
            y={middle.y - RUN.cellH / 2}
            width={RUN.cellW}
            height={RUN.cellH}
            fill="var(--bg-surface)"
            stroke="currentColor"
            strokeOpacity={0.6}
          />
        );
      })}
      {digit !== null ? (
        <text x={at.x} y={at.y + 12} fontSize={34} fontWeight={700} textAnchor="middle" className="fill-current">
          {digit}
        </text>
      ) : (
        mark && (
          <text x={at.x} y={at.y + 8} fontSize={22} textAnchor="middle" className="fill-current">
            {mark === "right" ? "✓" : "✗"}
          </text>
        )
      )}
      {progress === null ? (
        <Heaps answers={answers} />
      ) : (
        <text x={RUN.width / 2} y={215} fontSize={14} textAnchor="middle" className="fill-current">
          {progress}
        </text>
      )}
    </svg>
  );
}

const FIRST_HUE = 2;
const SECOND_HUE = 4;
/** The two cards' drawing in its own units. */
const STAGES = { width: 400, height: 196, left: 82, right: 390, tall: 24 } as const;
const ROWS = { first: 14, head: 52, second: 90 } as const;

/** The axis of time both of the model's cards fit on at any delay, ms: it stands still while the delay moves. */
function axisMs(p: Pair): number {
  return Math.ceil((1000 + secondMs(p, 1000)) / 500) * 500;
}

/** The drawing's key: a swatch and its word, in two columns. */
function StagesKey() {
  const { t } = useTranslation();
  const swatches: { key: string; mark: ReactNode }[] = [
    {
      key: "see",
      mark: <rect width={16} height={10} fill="currentColor" fillOpacity={0.25} stroke="currentColor" />,
    },
    { key: "press", mark: <rect width={16} height={10} fill="currentColor" stroke="currentColor" /> },
    { key: "change", mark: <rect width={16} height={10} fill="none" stroke="currentColor" strokeWidth={2} /> },
    {
      key: "wait",
      mark: <line y1={5} x2={16} y2={5} stroke="currentColor" strokeWidth={2} strokeDasharray="3 3" />,
    },
  ];
  return (
    <g>
      {swatches.map(({ key, mark }, k) => (
        <g key={key} transform={`translate(${STAGES.left + (k % 2) * 156} ${158 + Math.floor(k / 2) * 18})`}>
          {mark}
          <text x={22} y={9.5} fontSize={12} className="fill-current">
            {t(`experiments.twotasks.stages.${key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The two cards in time: above the first one's seeing and pressing, below the second one's, and between them the one row for deciding,
 * where only one thing stands at a time. What the second card waits is dashed.
 */
export function StagesView({ pair, shown }: { pair: Pair; shown: TwotasksFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [first, second] = [hue(FIRST_HUE), hue(SECOND_HUE)];
  const most = axisMs(pair);
  const x = (ms: number) => STAGES.left + (ms / most) * (STAGES.right - STAGES.left);
  const step = most > 2000 ? 1000 : 500;
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  const seen = pair.see_ms;
  const decided = seen + pair.decide_ms;
  const secondSeen = pair.delay_ms + pair.see_ms;
  const secondDecided = shown.second_from_ms + pair.decide_ms;
  const middle = ROWS.second + STAGES.tall / 2;
  const block = (row: keyof typeof ROWS, from: number, long: number, colour: string, faint = false) => (
    <rect
      x={x(from)}
      y={ROWS[row]}
      width={x(from + long) - x(from)}
      height={STAGES.tall}
      fill={colour}
      fillOpacity={faint ? 0.25 : 1}
      stroke={colour}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${STAGES.width} ${STAGES.height}`}
      role="img"
      aria-label={t("experiments.twotasks.view_stages")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={STAGES.left}
        y={ROWS.head - 5}
        width={STAGES.right - STAGES.left}
        height={STAGES.tall + 10}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {(["first", "head", "second"] as const).map((row) => (
        <text key={row} x={6} y={ROWS[row] + 16} fontSize={12} className="fill-current">
          {t(`experiments.twotasks.stages.${row}`)}
        </text>
      ))}
      {block("first", 0, pair.see_ms, first, true)}
      {block("head", seen, pair.decide_ms, first)}
      {block("first", decided, pair.press_ms, first)}
      {pair.switch_ms > 0 && (
        <rect
          x={x(decided)}
          y={ROWS.head + 1}
          width={x(pair.switch_ms) - x(0)}
          height={STAGES.tall - 2}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      {block("second", pair.delay_ms, pair.see_ms, second, true)}
      {shown.wait_ms > 0 && (
        <line
          data-testid="wait"
          x1={x(secondSeen)}
          y1={middle}
          x2={x(shown.second_from_ms)}
          y2={middle}
          stroke={second}
          strokeWidth={2.5}
          strokeDasharray="4 3"
        />
      )}
      {block("head", shown.second_from_ms, pair.decide_ms, second)}
      {block("second", secondDecided, pair.press_ms, second)}
      <line x1={STAGES.left} y1={122} x2={STAGES.right} y2={122} stroke="currentColor" />
      {ticks.map((ms) => (
        <text key={ms} x={x(ms)} y={135} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(ms / 1000, step < 1000 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={STAGES.right} y={149} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.twotasks.chart.time")}
      </text>
      <StagesKey />
    </svg>
  );
}

/** The chart of the second answer over the delay. */
const WAIT = { width: 400, height: 196, left: 48, right: 386, top: 26, foot: 152 } as const;
const DELAY_MOST = 1000;

/** How long the second answer takes from its own card on, over how long after the first that card comes: down, then level. */
export function WaitView({ pair, shown }: { pair: Pair; shown: TwotasksFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const second = hue(SECOND_HUE);
  const most = Math.ceil((secondMs(pair, 0) + 100) / 500) * 500;
  const step = most > 2000 ? 1000 : 500;
  const x = (ms: number) => WAIT.left + (ms / DELAY_MOST) * (WAIT.right - WAIT.left);
  const y = (ms: number) => WAIT.foot - (ms / most) * (WAIT.foot - WAIT.top);
  const free = Math.min(DELAY_MOST, shown.free_ms);
  const line = [0, free, DELAY_MOST].map((ms) => `${x(ms).toFixed(1)},${y(secondMs(pair, ms)).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${WAIT.width} ${WAIT.height}`}
      role="img"
      aria-label={t("experiments.twotasks.view_wait")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step).map((ms) => (
        <g key={ms}>
          <line x1={WAIT.left} y1={y(ms)} x2={WAIT.right} y2={y(ms)} stroke="currentColor" opacity={ms ? 0.2 : 1} />
          <text x={WAIT.left - 6} y={y(ms) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(ms / 1000, 1, locale)}
          </text>
        </g>
      ))}
      {[0, 250, 500, 750, 1000].map((ms) => (
        <text key={ms} x={x(ms)} y={WAIT.foot + 15} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(ms / 1000, 2, locale)}
        </text>
      ))}
      <line
        x1={WAIT.left}
        y1={y(shown.alone_ms)}
        x2={WAIT.right}
        y2={y(shown.alone_ms)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={line.join(" ")} fill="none" stroke={second} strokeWidth={3} />
      <circle cx={x(pair.delay_ms)} cy={y(shown.second_ms)} r={5.5} fill={second} stroke="var(--bg-surface)" />
      <text x={6} y={14} fontSize={12} className="fill-current">
        {t("experiments.twotasks.chart.second")}
      </text>
      <text x={WAIT.right} y={WAIT.foot + 33} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.twotasks.chart.delay")}
      </text>
    </svg>
  );
}

/** The measured means' bars in their own units, from naught. */
const BARS = { width: 400, height: 164, left: 8, long: 270 } as const;

/** What 32 people took in the laboratory: a question alone, the same again in a mixed row, and a change of the question. */
export function MeasuredView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const costs = published();
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const bars: { kind: Kind; ms: number; more: number }[] = [
    { kind: "alone", ms: ALONE_MS, more: 0 },
    { kind: "same", ms: STAYED_MS, more: costs.mixing_ms },
    { kind: "new", ms: CHANGED_MS, more: costs.switch_ms },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.twotasks.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ kind, ms, more }, k) => {
        const y = 8 + k * 50;
        const length = (ms / CHANGED_MS) * BARS.long;
        return (
          <g key={kind}>
            <text x={BARS.left} y={y + 11} fontSize={12} className="fill-current">
              {t(`experiments.twotasks.trick.${kind}`)}
            </text>
            <rect x={BARS.left} y={y + 18} width={length} height={18} rx={2} fill={hue(HUES[kind])} />
            <text x={BARS.left + length + 6} y={y + 32} fontSize={13} className="fill-current">
              {more ? `${n(ms)} ms (+${n(more)})` : `${n(ms)} ms`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
