/**
 * The drawings of how many are calling out there: `ProductView` (the seven factors as steps on a
 * scale of powers of ten, and under them the columns of all draws), `SpanView` (the trick), and
 * `useNumbers`, a power of ten written out.
 *
 * Apart from `drake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `drake-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/drake.ts`).
 */

import { useTranslation } from "react-i18next";
import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { civilizations, COLUMNS, columnWidth, FACTORS, TOP_POWER, type Guess, type Odds } from "./simulate/drake";
import { STAGE, VIEW_FRAME } from "./stage";

/** Drawn 400 wide with words of 11, so that on a phone's 350 px they are still 9 px high. */
const WIDTH = 400;
const SIDE_GAP = 8;
const FONT = 11;
/** A factor's row: its words, under them its step. */
const ROW = { high: 30, words: 13, bar: 18, thick: 8 } as const;
const SUM_Y = FACTORS.length * ROW.high;
/** The columns under the rows, and the height of the drawing with and without them. */
const CHART = { top: SUM_Y + 42, base: SUM_Y + 132, height: SUM_Y + 152 } as const;
const PLAIN = { base: SUM_Y + 34, height: SUM_Y + 54 } as const;
/** The first three factors are estimated from measurements, the last four are guesses. */
const MEASURED = 3;
export const MEASURED_HUE = 2;
export const GUESSED_HUE = 4;
const DRAWS_HUE = 1;
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** Green Bank's guesses of 1961, the lowest and the highest (Wikipedia, "Drake equation"); what the meeting itself concluded
 *  for N, 1000 to 100 million, stands in the text. */
export const GREEN_BANK: Readonly<Record<"low" | "high", Guess>> = {
  low: { rate: 1, planets: 0.2, habitable: 1, life: 1, mind: 1, signal: 0.1, years: 1000 },
  high: { rate: 1, planets: 0.5, habitable: 5, life: 1, mind: 1, signal: 0.2, years: 1e8 },
};
/** The lowest and highest published estimate of N the preprint names. */
const PUBLISHED = [3e-4, 1e8] as const;

/** `10^power` in the reader's language: written out from a thousandth to a thousand million, else before a power of ten. */
export function useNumbers(): (power: number) => string {
  const locale = useLocale();
  return (power) => {
    if (power >= -3 && power < 9) return formatSig(10 ** power, locale, 3);
    // Not through 10^power: a draw may lie below the smallest number a computer holds.
    const whole = Math.floor(power);
    const { mantissa, exponent } = splitPowerOfTen(10 ** (power - whole), { digits: 1 });
    return `${formatNumber(mantissa, 1, locale)}\u00a0·\u00a010${superscriptNumber(whole + exponent)}`;
  };
}

/** Where a power of ten stands on a scale from `low` to `high`; outside it, at its end. */
const place = (power: number, low: number, high: number) =>
  SIDE_GAP + ((Math.min(high, Math.max(low, power)) - low) / (high - low)) * (WIDTH - 2 * SIDE_GAP);

const powerLabel = (power: number) => (power === 0 ? "1" : `10${superscriptNumber(power)}`);

/** A tick's words, kept inside the drawing. */
function Tick({ x, y, label, font = FONT }: { x: number; y: number; label: string; font?: number }) {
  const anchor = x < 24 ? "start" : x > WIDTH - 24 ? "end" : "middle";
  return (
    <text x={x} y={y} fontSize={font} textAnchor={anchor} className="fill-current">
      {label}
    </text>
  );
}

/** The seven steps: each factor starts where the last one ended. */
function Steps({ powers, low }: { powers: readonly number[]; low: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const write = useNumbers();
  const at = (power: number) => place(power, low, TOP_POWER);
  const ends = powers.map((_, i) => powers.slice(0, i + 1).reduce((sum, p) => sum + p, 0));
  return (
    <>
      {FACTORS.map((name, i) => {
        const top = i * ROW.high;
        const [from, to] = [at(i === 0 ? 0 : ends[i - 1]), at(ends[i])];
        const colour = hue(i < MEASURED ? MEASURED_HUE : GUESSED_HUE);
        return (
          <g key={name}>
            <line
              x1={to}
              y1={top + ROW.bar}
              x2={to}
              y2={top + ROW.high + (i === FACTORS.length - 1 ? 20 : ROW.bar)}
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeDasharray="2 3"
            />
            {/* A factor of one is no step: a mark says that it stands there all the same. */}
            <rect
              x={Math.min(from, to) - 1}
              y={top + ROW.bar}
              width={Math.abs(to - from) + 2}
              height={ROW.thick}
              fill={colour}
            />
            <g fontSize={FONT} className="fill-current" {...HALO}>
              <text x={SIDE_GAP} y={top + ROW.words}>
                {t(`experiments.drake.factors.${name}`)}
              </text>
              <text x={WIDTH - SIDE_GAP} y={top + ROW.words} textAnchor="end">
                {write(powers[i])}
              </text>
            </g>
          </g>
        );
      })}
      <circle cx={at(ends[ends.length - 1])} cy={SUM_Y + 24} r={5} className="fill-current" />
      <g fontSize={FONT + 2} fontWeight={600} className="fill-current" {...HALO}>
        <text x={SIDE_GAP} y={SUM_Y + ROW.words}>
          {t("experiments.drake.play.product")}
        </text>
        <text x={WIDTH - SIDE_GAP} y={SUM_Y + ROW.words} textAnchor="end">
          N = {write(ends[ends.length - 1])}
        </text>
      </g>
    </>
  );
}

/** All draws in their columns, and the line where they should end. */
function Columns({ tally, shares }: { tally: readonly number[]; shares: readonly number[] }) {
  const hue = useChartHue();
  const count = tally.reduce((sum, n) => sum + n, 0);
  const parts = tally.map((n) => (count ? n / count : 0));
  const most = Math.max(1.25 * Math.max(...shares), ...parts);
  const wide = (WIDTH - 2 * SIDE_GAP) / COLUMNS;
  const y = (part: number) => CHART.base - (part / most) * (CHART.base - CHART.top);
  const line = shares
    .map((part, i) => `${i ? "L" : "M"}${SIDE_GAP + i * wide},${y(part)} H${SIDE_GAP + (i + 1) * wide}`)
    .join(" ");
  return (
    <>
      {parts.map((part, i) => (
        <rect
          key={i}
          x={SIDE_GAP + i * wide + 0.5}
          y={y(part)}
          width={wide - 1}
          height={CHART.base - y(part)}
          fill={hue(DRAWS_HUE)}
          fillOpacity={0.6}
        />
      ))}
      <path d={line} fill="none" stroke="currentColor" strokeWidth={1.2} />
    </>
  );
}

/**
 * The seven factors one under the other on one scale of powers of ten: to multiply is to go right
 * or left by the factor's power, and where the last step ends is N. With `draws`, below them the
 * columns of every N drawn so far, on the same scale, and as a line how they should fall.
 */
export function ProductView({
  powers,
  draws,
}: {
  /** The seven factors as powers of ten; null before the first draw. */
  powers: readonly number[] | null;
  draws?: { spread: number; tally: readonly number[]; shares: readonly number[] };
}) {
  const { t } = useTranslation();
  const width = draws ? columnWidth(draws.spread) : 1;
  const low = TOP_POWER - COLUMNS * width;
  const { base, height } = draws ? CHART : PLAIN;
  const ticks = Array.from({ length: 9 }, (_, i) => (i - 6) * 8 * width).filter((p) => p >= low && p <= TOP_POWER);
  const one = place(0, low, TOP_POWER);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="img"
      aria-label={t(`experiments.drake.${draws ? "view_draws" : "view_product"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={one} y1={4} x2={one} y2={base} stroke="currentColor" strokeOpacity={0.35} />
      {draws && <Columns tally={draws.tally} shares={draws.shares} />}
      <line x1={SIDE_GAP} y1={base} x2={WIDTH - SIDE_GAP} y2={base} stroke="currentColor" />
      {ticks.map((power) => (
        <Tick key={power} x={place(power, low, TOP_POWER)} y={base + 14} label={powerLabel(power)} />
      ))}
      {powers && <Steps powers={powers} low={low} />}
    </svg>
  );
}

/** Drawn within a card, narrower than the play's views: so the words are larger here. */
const SPAN = { low: -70, high: 10, height: 172, first: 14, row: 40, base: 146, font: 12 } as const;

/** Three spans of N on one scale: Green Bank's guesses multiplied, the published estimates, eight in ten of the draws at `odds`. */
export function SpanView({ odds }: { odds: Odds }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const write = useNumbers();
  const at = (power: number) => place(power, SPAN.low, SPAN.high);
  const spans = [
    { key: "bank", from: Math.log10(civilizations(GREEN_BANK.low)), to: Math.log10(civilizations(GREEN_BANK.high)) },
    { key: "published", from: Math.log10(PUBLISHED[0]), to: Math.log10(PUBLISHED[1]) },
    { key: "draws", from: odds.low_power, to: odds.high_power },
  ];
  const drawn = SPAN.first + 2 * SPAN.row;
  const [median, mean] = [Math.log10(odds.median), Math.log10(odds.mean)];
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${SPAN.height}`}
      role="img"
      aria-label={t("experiments.drake.view_spans")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={at(0)} y1={4} x2={at(0)} y2={SPAN.base} stroke="currentColor" strokeOpacity={0.35} />
      {spans.map(({ key, from, to }, i) => (
        <g key={key}>
          <rect
            x={at(from)}
            y={SPAN.first + i * SPAN.row + 6}
            width={at(to) - at(from)}
            height={10}
            fill={hue(i === 2 ? DRAWS_HUE : GUESSED_HUE)}
          />
          <text x={SIDE_GAP} y={SPAN.first + i * SPAN.row} fontSize={SPAN.font} className="fill-current" {...HALO}>
            {t(`experiments.drake.spans.${key}`)}
          </text>
        </g>
      ))}
      {[median, mean].map((power) => (
        <line
          key={power}
          x1={at(power)}
          y1={drawn + 2}
          x2={at(power)}
          y2={drawn + 20}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      <g fontSize={SPAN.font} className="fill-current" {...HALO}>
        <text x={at(median) - 4} y={drawn + 32} textAnchor="end">
          {t("experiments.drake.spans.median", { value: write(median) })}
        </text>
        <text x={WIDTH - SIDE_GAP} y={drawn} textAnchor="end">
          {t("experiments.drake.spans.mean", { value: write(mean) })}
        </text>
      </g>
      <line x1={SIDE_GAP} y1={SPAN.base} x2={WIDTH - SIDE_GAP} y2={SPAN.base} stroke="currentColor" />
      {[-60, -40, -20, 0].map((power) => (
        <Tick key={power} x={at(power)} y={SPAN.base + 15} label={powerLabel(power)} font={SPAN.font} />
      ))}
    </svg>
  );
}
