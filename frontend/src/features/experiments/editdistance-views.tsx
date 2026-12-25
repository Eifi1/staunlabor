/**
 * The drawings of the page "How far is house from mouse": `TableView` (the table being filled, and the
 * two words under one another), `GuessView` (how far each word of the list is from what was typed) and
 * `WaysView` (boxes to fill against ways to try).
 *
 * Apart from `editdistance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every
 * number drawn is the port's (`simulate/editdistance.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { allWays, lettersOf, MOST_LETTERS, type Step } from "./simulate/editdistance";
import { STAGE, VIEW_FRAME } from "./stage";

const WAY_HUE = 2;
const CHANGE_HUE = 4;

/** A distance as it is written: whole, or with its half. */
export const written = (cost: number, locale: string) => formatNumber(cost, Number.isInteger(cost) ? 0 : 1, locale);

/** The table's drawing in its own units: the table, and under it the words one above the other. */
const TABLE = { width: 400, height: 364, top: 6, across: 388, down: 290, words: 318, line: 17, mark: 24 } as const;

/** The marks between the two words: kept, changed, a letter dropped or added. */
const MARKS: Record<Step["kind"], string> = { keep: "|", change: "×", drop: "−", add: "+" };

/** The two words under one another as the way lines them up, a mark for every step between. */
function LinedUp({ a, b, steps }: { a: readonly string[]; b: readonly string[]; steps: readonly Step[] }) {
  const hue = useChartHue();
  const wide = Math.min(TABLE.mark, TABLE.across / Math.max(1, steps.length));
  const x0 = (TABLE.width - steps.length * wide) / 2;
  const size = Math.min(14, wide * 0.85);
  return (
    <g fontSize={size} textAnchor="middle" className="fill-current font-mono" data-testid="lined-up">
      {steps.map((step, k) => {
        const x = x0 + (k + 0.5) * wide;
        return (
          <g key={k} data-kind={step.kind}>
            {step.kind !== "keep" && (
              <rect
                x={x - wide / 2 + 0.5}
                y={TABLE.words - 13}
                width={wide - 1}
                height={2 * TABLE.line + 17}
                rx={3}
                fill={hue(CHANGE_HUE)}
                fillOpacity={0.25}
              />
            )}
            <text x={x} y={TABLE.words}>
              {step.kind === "add" ? "" : a[step.i - 1]}
            </text>
            <text x={x} y={TABLE.words + TABLE.line}>
              {MARKS[step.kind]}
            </text>
            <text x={x} y={TABLE.words + 2 * TABLE.line}>
              {step.kind === "drop" ? "" : b[step.j - 1]}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The table, `built` of its boxes filled row by row; whole, the way back stands out. */
export function TableView({
  a: down,
  b: right,
  table,
  steps,
  built,
  onPick,
}: {
  a: string;
  b: string;
  table: readonly (readonly number[])[];
  steps: readonly Step[];
  built: number;
  /** A box pressed: the table filled as far as it. */
  onPick?: (built: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = lettersOf(down);
  const b = lettersOf(right);
  const wide = Math.min(44, TABLE.across / (b.length + 2));
  const tall = Math.min(36, TABLE.down / (a.length + 2));
  const size = Math.min(15, tall * 0.62, wide * 0.42);
  const x0 = (TABLE.width - (b.length + 2) * wide) / 2;
  const x = (j: number) => x0 + (j + 1) * wide;
  const y = (i: number) => TABLE.top + (i + 1) * tall;
  const whole = built >= a.length * b.length;
  const way = new Set(["0,0", ...steps.map((step) => `${step.i},${step.j}`)]);
  /** Which box this is, counted row by row from 1; naught in the first row and column. */
  const order = (i: number, j: number) => (i === 0 || j === 0 ? 0 : (i - 1) * b.length + j);
  const now = whole || built === 0 ? null : [Math.floor((built - 1) / b.length) + 1, ((built - 1) % b.length) + 1];
  const asked = (i: number, j: number) =>
    now !== null && order(i, j) !== built && [0, 1].includes(now[0] - i) && [0, 1].includes(now[1] - j);
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.editdistance.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={size} textAnchor="middle" className="fill-current">
        {a.map((letter, i) => (
          <text key={i} x={x(-1) + wide / 2} y={y(i + 1) + tall / 2 + size * 0.36} fontWeight={700}>
            {letter}
          </text>
        ))}
        {b.map((letter, j) => (
          <text key={j} x={x(j + 1) + wide / 2} y={y(-1) + tall / 2 + size * 0.36} fontWeight={700}>
            {letter}
          </text>
        ))}
        {table.map((row, i) =>
          row.map((cost, j) => {
            const nth = order(i, j);
            const current = now !== null && nth === built;
            const marked = whole ? way.has(`${i},${j}`) : asked(i, j);
            return (
              <g
                key={`${i},${j}`}
                className={onPick && nth > 0 ? "cursor-pointer" : undefined}
                onClick={onPick && nth > 0 ? () => onPick(nth) : undefined}
              >
                <rect
                  x={x(j)}
                  y={y(i)}
                  width={wide}
                  height={tall}
                  fill={marked || current ? hue(current ? CHANGE_HUE : WAY_HUE) : "transparent"}
                  fillOpacity={0.3}
                  stroke="currentColor"
                  strokeOpacity={0.3}
                  strokeWidth={0.8}
                />
                {nth <= built && (
                  <text x={x(j) + wide / 2} y={y(i) + tall / 2 + size * 0.36}>
                    {written(cost, locale)}
                  </text>
                )}
              </g>
            );
          }),
        )}
      </g>
      {whole && <LinedUp a={a} b={b} steps={steps} />}
    </svg>
  );
}

/** The list's drawing: a row for each word. */
const LIST = { width: 400, left: 78, right: 356, top: 8, row: 18 } as const;

/** How far each word of the list is from the one typed, the nearest first. */
export function GuessView({ ranked, least }: { ranked: readonly (readonly [string, number])[]; least: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(5, ...ranked.map(([, cost]) => cost));
  return (
    <svg
      viewBox={`0 0 ${LIST.width} ${2 * LIST.top + ranked.length * LIST.row}`}
      role="img"
      aria-label={t("experiments.editdistance.view_guess")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ranked.map(([word, cost], k) => {
        const y = LIST.top + k * LIST.row;
        const near = cost === least;
        const long = (cost / most) * (LIST.right - LIST.left);
        return (
          <g key={word} fontSize={12} data-testid={near ? "nearest" : undefined}>
            <text x={12} y={y + 13} fontWeight={near ? 700 : 400} className="fill-current">
              {word}
            </text>
            <rect
              x={LIST.left}
              y={y + 3}
              width={long}
              height={12}
              rx={2}
              fill={near ? hue(CHANGE_HUE) : "currentColor"}
              fillOpacity={near ? 1 : 0.35}
            />
            <text x={LIST.left + long + 6} y={y + 13} className="fill-current">
              {written(cost, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart of the trick: how much there is to do, over the length of both words. */
const WAYS = { width: 400, height: 250, left: 52, right: 386, top: 36, bottom: 212, decades: 11 } as const;
const TICKS = [
  [0, "1"],
  [3, "1000"],
  [6, "10⁶"],
  [9, "10⁹"],
] as const;

/** Boxes to fill and ways to try for two words of one length, on a scale of powers of ten. */
export function WaysView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lengths = Array.from({ length: MOST_LETTERS }, (_, k) => k + 1);
  const x = (n: number) => WAYS.left + 10 + ((n - 1) / (MOST_LETTERS - 1)) * (WAYS.right - WAYS.left - 20);
  const y = (v: number) => WAYS.bottom - (Math.log10(v) / WAYS.decades) * (WAYS.bottom - WAYS.top);
  const lines = [
    { key: "ways", colour: hue(CHANGE_HUE), value: (n: number) => allWays(n, n) },
    { key: "boxes", colour: hue(WAY_HUE), value: (n: number) => n * n },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${WAYS.width} ${WAYS.height}`}
      role="img"
      aria-label={t("experiments.editdistance.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {TICKS.map(([power, label]) => (
        <g key={power}>
          <line
            x1={WAYS.left}
            y1={y(10 ** power)}
            x2={WAYS.right}
            y2={y(10 ** power)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={WAYS.left - 6} y={y(10 ** power) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      {lengths
        .filter((n) => n % 2 === 1)
        .map((n) => (
          <text key={n} x={x(n)} y={228} fontSize={11} textAnchor="middle" className="fill-current">
            {n}
          </text>
        ))}
      <text x={(WAYS.left + WAYS.right) / 2} y={244} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.editdistance.chart.letters")}
      </text>
      {lines.map(({ key, colour, value }, k) => (
        <g key={key}>
          <rect x={12 + k * 195} y={10} width={9} height={9} fill={colour} />
          <text x={26 + k * 195} y={19} fontSize={12} className="fill-current">
            {t(`experiments.editdistance.chart.${key}`)}
          </text>
          <polyline
            points={lengths.map((n) => `${x(n).toFixed(1)},${y(value(n)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2}
          />
          {lengths.map((n) => (
            <circle key={n} cx={x(n)} cy={y(value(n))} r={2.6} fill={colour} />
          ))}
        </g>
      ))}
    </svg>
  );
}
