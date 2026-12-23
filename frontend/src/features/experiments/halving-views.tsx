/**
 * The drawings of the page on a million in twenty questions: `LineView` (the
 * number line and the last questions on it, each time drawn out to the full
 * width), `StairsView` (how many numbers are left after each question),
 * `TreeView` (three questions, eight ends) and `CutView` (the questions on
 * average over where one cuts).
 *
 * Apart from `halving-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). Every number drawn is the port's (`simulate/halving.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Question } from "./halving-state";
import { answered, effort, LEAST_SHARE, least, MOST_SHARE, sizeOf, type Span } from "./simulate/halving";
import { STAGE, VIEW_FRAME } from "./stage";

const LEFT_HUE = 0;
const HALF_HUE = 1;
const STRONG = { fill: "var(--text-primary)", fontWeight: 600 } as const;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;

const useCount = () => {
  const locale = useLocale();
  return (value: number) => formatNumber(value, 0, locale);
};

// ── the number line ──────────────────────────────────────────────────────────

const LINE = { width: 480, height: 292, left: 14, right: 466, scale: 24, last: 234, step: 43, bar: 15 } as const;
const WIDTH = LINE.right - LINE.left;
/** Questions kept in sight above what is left. */
const KEPT = 4;
/** Up to so many numbers stand apart on the line, and up to so many with their names. */
const APART = 16;
const NAMED = 8;
/** From a million on the names are longer than an eighth of the line. */
const NAMED_LONG = 4;

const alongLine = (span: Span, edge: number) => LINE.left + ((edge - span.low) / sizeOf(span)) * WIDTH;

/** One question of before: the part that stays in colour, drawn out to the next bar's full width. */
function Asked({ question: { before, cut, greater }, y }: { question: Question; y: number }) {
  const hue = useChartHue();
  const at = alongLine(before, cut + 1);
  const [from, to] = greater ? [at, LINE.right] : [LINE.left, at];
  const foot = y + LINE.bar;
  const next = y + LINE.step;
  return (
    <g>
      <rect x={LINE.left} y={y} width={WIDTH} height={LINE.bar} fill="currentColor" opacity={0.22} />
      <rect x={from} y={y} width={Math.max(1, to - from)} height={LINE.bar} fill={hue(LEFT_HUE)} opacity={0.75} />
      <path
        d={`M${from} ${foot}H${Math.max(from + 1, to)}L${LINE.right} ${next}H${LINE.left}Z`}
        fill={hue(LEFT_HUE)}
        opacity={0.14}
      />
    </g>
  );
}

/** What is left, across the full width: its ends, or each number, and where the next question cuts. */
function Left({ span, cut, y }: { span: Span; cut: number | null; y: number }) {
  const hue = useChartHue();
  const count = useCount();
  const size = sizeOf(span);
  const foot = y + LINE.bar;
  const at = cut === null ? 0 : alongLine(span, cut + 1);
  const named = size <= (span.high < 1e6 ? NAMED : NAMED_LONG);
  return (
    <g>
      <rect x={LINE.left} y={y} width={WIDTH} height={LINE.bar} fill={hue(LEFT_HUE)} />
      {size <= APART &&
        Array.from({ length: size - 1 }, (_, k) => (
          <path
            key={k}
            d={`M${alongLine(span, span.low + k + 1)} ${y}v${LINE.bar}`}
            stroke="var(--bg-surface-2)"
            strokeWidth={2}
          />
        ))}
      {cut !== null && (
        <>
          <path d={`M${at} ${y - 6}V${foot + 6}`} stroke="var(--text-primary)" strokeWidth={3} />
          <text x={Math.min(415, Math.max(65, at))} y={foot + 20} fontSize={14} textAnchor="middle" {...STRONG}>
            {`> ${count(cut)}?`}
          </text>
        </>
      )}
      {named ? (
        Array.from({ length: size }, (_, k) => (
          <text
            key={k}
            x={alongLine(span, span.low + k + 0.5)}
            y={foot + (size === 1 ? 26 : 38)}
            fontSize={size === 1 ? 22 : 12.5}
            textAnchor="middle"
            {...(size === 1 ? STRONG : { className: "fill-current" })}
          >
            {count(span.low + k)}
          </text>
        ))
      ) : (
        <>
          <text x={LINE.left} y={foot + 38} fontSize={12.5} className="fill-current">
            {count(span.low)}
          </text>
          <text x={LINE.right} y={foot + 38} fontSize={12.5} textAnchor="end" className="fill-current">
            {count(span.high)}
          </text>
        </>
      )}
    </g>
  );
}

/**
 * On top the whole number line to scale, what is left in colour, soon a hair;
 * drawn out from it the last questions, each on a bar of what was possible then,
 * and at the foot what is left now with the next cut.
 */
export function LineView({
  numbers,
  asked,
  cut,
}: {
  numbers: number;
  asked: readonly Question[];
  /** Where the next question cuts; null once one number is left. */
  cut: number | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const count = useCount();
  const whole = { low: 1, high: numbers };
  const last = asked[asked.length - 1];
  const span = last ? answered(last.before, last.cut, last.greater) : whole;
  const kept = asked.slice(-KEPT);
  const from = alongLine(whole, span.low);
  const width = Math.max(2, (sizeOf(span) / numbers) * WIDTH);
  const top = LINE.last - kept.length * LINE.step;
  // The first bar shown, at its true place on the whole line.
  const first = kept.length ? kept[0].before : whole;
  return (
    <svg
      viewBox={`0 0 ${LINE.width} ${LINE.height}`}
      role="img"
      aria-label={t("experiments.halving.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={LINE.left} y={17} fontSize={12.5} className="fill-current">
        1
      </text>
      <text x={LINE.right} y={17} fontSize={12.5} textAnchor="end" className="fill-current">
        {count(numbers)}
      </text>
      <rect x={LINE.left} y={LINE.scale} width={WIDTH} height={8} fill="currentColor" opacity={0.22} />
      <rect x={Math.min(from, LINE.right - 2)} y={LINE.scale} width={width} height={8} fill={hue(LEFT_HUE)} />
      {width < 12 && (
        <path
          d={`M${from + width / 2} ${LINE.scale + 11}l-5 9h10Z`}
          fill={hue(LEFT_HUE)}
          transform={`translate(${Math.min(0, LINE.right - 5 - from)} 0)`}
        />
      )}
      <path
        d={`M${alongLine(whole, first.low)} ${LINE.scale + 8}H${alongLine(whole, first.high + 1)}L${LINE.right} ${top}H${LINE.left}Z`}
        fill={hue(LEFT_HUE)}
        opacity={0.14}
      />
      {kept.map((question, k) => (
        <Asked key={asked.length - kept.length + k} question={question} y={top + k * LINE.step} />
      ))}
      <Left span={span} cut={cut} y={LINE.last} />
    </svg>
  );
}

// ── the stairs ───────────────────────────────────────────────────────────────

const STAIRS = { width: 480, height: 214, left: 100, right: 466, top: 16, base: 170 } as const;

/** Round steps for an axis with at most ten of them. */
const stepFor = (most: number) => [1, 2, 5, 10, 20, 50].find((s) => most / s <= 10) ?? 100;

/** After each question the numbers left, each line a thousandth of the one above; dotted, always a half. */
export function StairsView({ numbers, asked }: { numbers: number; asked: readonly Question[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const count = useCount();
  const fewest = least(numbers);
  const most = Math.max(fewest, asked.length);
  const x = (question: number) => STAIRS.left + (question / most) * (STAIRS.right - STAIRS.left);
  const y = (left: number) => STAIRS.base - (Math.log(left) / Math.log(numbers)) * (STAIRS.base - STAIRS.top);
  const sizes = [numbers, ...asked.map((q) => sizeOf(answered(q.before, q.cut, q.greater)))];
  const marks = [1, 1e3, 1e6, 1e9].filter((mark) => mark < numbers);
  const halves = Array.from({ length: fewest + 1 }, (_, k) => Math.ceil(numbers / 2 ** k));
  const step = stepFor(most);
  const way = sizes
    .slice(1)
    .reduce((path, left, k) => `${path}H${x(k + 1).toFixed(1)}V${y(left).toFixed(1)}`, `M${x(0)} ${y(numbers)}`);
  return (
    <svg
      viewBox={`0 0 ${STAIRS.width} ${STAIRS.height}`}
      role="img"
      aria-label={t("experiments.halving.view_stairs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[...marks, numbers].map((mark) => (
        <g key={mark}>
          <path d={`M${STAIRS.left} ${y(mark)}H${STAIRS.right}`} stroke="currentColor" opacity={mark > 1 ? 0.3 : 1} />
          <text x={STAIRS.left - 6} y={y(mark) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {count(mark)}
          </text>
        </g>
      ))}
      {halves.map((left, k) => (
        <circle key={k} cx={x(k)} cy={y(left)} r={2.6} fill={hue(HALF_HUE)} />
      ))}
      <path d={way} fill="none" stroke={hue(LEFT_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      <circle cx={x(asked.length)} cy={y(sizes[sizes.length - 1])} r={5} fill={hue(LEFT_HUE)} />
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => (
        <text key={k} x={x(k * step)} y={STAIRS.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {k * step}
        </text>
      ))}
      <text x={STAIRS.right} y={STAIRS.height - 8} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.halving.stairs_axis")}
      </text>
    </svg>
  );
}

// ── the trick: the tree and the cut ──────────────────────────────────────────

const TREE = { width: 480, height: 196, left: 20, right: 460, top: 24, step: 46 } as const;
/** The number whose way is drawn thick. */
const EXAMPLE = 6;

/** Three questions for eight numbers: no to the left, yes to the right, eight ends. */
export function TreeView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const cell = (TREE.right - TREE.left) / 8;
  const x = (low: number, high: number) => TREE.left + ((low - 1 + high) / 2) * cell;
  const y = (level: number) => TREE.top + level * TREE.step;
  const branches = [0, 1, 2].flatMap((level) => {
    const size = 8 >> level;
    return Array.from({ length: 1 << level }, (_, k) => {
      const low = k * size + 1;
      return { level, low, half: low + size / 2, high: low + size - 1 };
    });
  });
  const line = (level: number, x1: number, x2: number, on: boolean) => (
    <path
      d={`M${x1} ${y(level)}L${x2} ${y(level + 1)}`}
      stroke={on ? hue(LEFT_HUE) : "currentColor"}
      strokeWidth={on ? 4 : 1.3}
      opacity={on ? 1 : 0.55}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${TREE.width} ${TREE.height}`}
      role="img"
      aria-label={t("experiments.halving.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {branches.map(({ level, low, half, high }) => {
        const has = (from: number, to: number) => from <= EXAMPLE && EXAMPLE <= to;
        return (
          <g key={`${level}-${low}`}>
            {line(level, x(low, high), x(low, half - 1), has(low, half - 1))}
            {line(level, x(low, high), x(half, high), has(half, high))}
          </g>
        );
      })}
      {branches.map(({ level, low, half, high }) => (
        <text
          key={`${level}-${low}`}
          x={x(low, high)}
          y={y(level) + 4}
          fontSize={13.5}
          textAnchor="middle"
          {...STRONG}
          {...HALO}
          strokeWidth={8}
        >
          {`> ${half - 1}?`}
        </text>
      ))}
      {Array.from({ length: 8 }, (_, k) => (
        <text
          key={k}
          x={x(k + 1, k + 1)}
          y={y(3) + 18}
          fontSize={15}
          textAnchor="middle"
          fontWeight={600}
          fill={k + 1 === EXAMPLE ? hue(LEFT_HUE) : "var(--text-primary)"}
        >
          {k + 1}
        </text>
      ))}
    </svg>
  );
}

const CUT = { width: 480, height: 246, left: 40, right: 466, top: 30, base: 204, most: 70 } as const;
const MILLION = 1e6;
/** The mean for every share up to a half; beyond, the parts have changed places and it is the same. */
const MEANS = Array.from({ length: MOST_SHARE - LEAST_SHARE + 1 }, (_, k) => {
  const share = LEAST_SHARE + k;
  return { share, average: effort(MILLION, share).average };
});
const VALLEY = [
  ...MEANS,
  ...MEANS.slice(0, -1)
    .reverse()
    .map(({ share, average }) => ({ share: 100 - share, average })),
];
/** The shares whose mean stands beside its dot. */
const TOLD = [10, 25, 50];

/** The questions on average to find one of a million, over the share the lower part gets: a flat-bottomed valley. */
export function CutView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (share: number) => CUT.left + (share / 100) * (CUT.right - CUT.left);
  const y = (questions: number) => CUT.base - (questions / CUT.most) * (CUT.base - CUT.top);
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.halving.view_cut")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 20, 40, 60].map((questions) => (
        <g key={questions}>
          <path d={`M${CUT.left} ${y(questions)}H${CUT.right}`} stroke="currentColor" opacity={questions ? 0.25 : 1} />
          <text x={CUT.left - 6} y={y(questions) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {questions}
          </text>
        </g>
      ))}
      {[0, 25, 50, 75, 100].map((share) => (
        <text key={share} x={x(share)} y={CUT.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {share}
        </text>
      ))}
      <text x={6} y={16} fontSize={12} className="fill-current">
        {t("experiments.halving.cut_axis_questions")}
      </text>
      <text x={CUT.right} y={CUT.height - 8} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.halving.cut_axis_share")}
      </text>
      <polyline
        points={VALLEY.map(({ share, average }) => `${x(share).toFixed(1)},${y(average).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LEFT_HUE)}
        strokeWidth={2.6}
      />
      {MEANS.filter(({ share }) => TOLD.includes(share)).map(({ share, average }) => (
        <g key={share}>
          <circle cx={x(share)} cy={y(average)} r={5} fill={hue(LEFT_HUE)} />
          <text
            x={x(share) + (share === MOST_SHARE ? 0 : 9)}
            y={y(average) - 9}
            fontSize={13.5}
            textAnchor={share === MOST_SHARE ? "middle" : "start"}
            {...STRONG}
            {...HALO}
          >
            {formatNumber(average, 2, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}
